export interface CorreiosCredentials {
  user: string;
  accessCode: string;
  postingCard: string;
  cepOrigem: string;
}

export interface ShippingQuote {
  serviceCode: string;
  serviceName: string;
  price: number;
  deliveryDays: number;
  estimated: boolean;
}

const PRATA_SERVICES = [
  { code: "03220", name: "SEDEX (Contrato Prata)" },
  { code: "03298", name: "PAC (Contrato Prata)" },
];

async function getCorreiosToken(creds: CorreiosCredentials): Promise<string> {
  const basic = Buffer.from(`${creds.user}:${creds.accessCode}`).toString("base64");
  const res = await fetch("https://api.correios.com.br/token/v1/autentica/cartaopostagem", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ numero: creds.postingCard }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Falha na autenticação Correios (${res.status}): ${text.slice(0, 140)}`);
  }

  const data = await res.json();
  if (!data?.token) {
    throw new Error("Token não retornado pela API dos Correios.");
  }
  return data.token;
}

export async function calculateCorreiosShipping(params: {
  cepDestino: string;
  pesoGramas?: number;
  comprimento?: number;
  largura?: number;
  altura?: number;
  creds?: Partial<CorreiosCredentials>;
}): Promise<{ quotes: ShippingQuote[]; mode: "CORREIOS_API" | "ESTIMATED"; warning?: string }> {
  const cepDestino = params.cepDestino.replace(/\D/g, "");
  const cepOrigem = (params.creds?.cepOrigem || process.env.CORREIOS_CEP_ORIGEM || "70070010").replace(/\D/g, "");
  const user = params.creds?.user || process.env.CORREIOS_USER || "";
  const accessCode = params.creds?.accessCode || process.env.CORREIOS_ACCESS_CODE || "";
  const postingCard = params.creds?.postingCard || process.env.CORREIOS_POSTING_CARD || "";

  const peso = Math.max(100, Math.round(params.pesoGramas || 300));
  const comprimento = Math.max(16, Math.round(params.comprimento || 20));
  const largura = Math.max(11, Math.round(params.largura || 15));
  const altura = Math.max(2, Math.round(params.altura || 10));

  const fallbackQuotes = (warning?: string) => ({
    mode: "ESTIMATED" as const,
    warning,
    quotes: [
      { serviceCode: "03220", serviceName: "SEDEX Expresso", price: 24.9, deliveryDays: 3, estimated: true },
      { serviceCode: "03298", serviceName: "PAC Econômico", price: 15.9, deliveryDays: 7, estimated: true },
    ],
  });

  if (!user || !accessCode || !postingCard) {
    return fallbackQuotes("Credenciais do Contrato Prata não preenchidas (usando tabela estimada).");
  }

  try {
    const token = await getCorreiosToken({ user, accessCode, postingCard, cepOrigem });

    const quotes: ShippingQuote[] = [];
    for (const svc of PRATA_SERVICES) {
      const precoUrl = `https://api.correios.com.br/preco/v1/nacional/${svc.code}?cepOrigem=${cepOrigem}&cepDestino=${cepDestino}&psObjeto=${peso}&tpObjeto=2&comprimento=${comprimento}&largura=${largura}&altura=${altura}`;
      const prazoUrl = `https://api.correios.com.br/prazo/v1/nacional/${svc.code}?cepOrigem=${cepOrigem}&cepDestino=${cepDestino}`;

      const [precoRes, prazoRes] = await Promise.all([
        fetch(precoUrl, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(prazoUrl, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (precoRes.ok) {
        const precoData = await precoRes.json();
        const prazoData = prazoRes.ok ? await prazoRes.json() : null;
        const rawPrice = String(precoData?.pcFinal || precoData?.pcBase || "0").replace(",", ".");
        const price = Number(rawPrice);
        const deliveryDays = Number(prazoData?.prazoEntrega || (svc.code === "03220" ? 3 : 7));

        if (Number.isFinite(price) && price > 0) {
          quotes.push({
            serviceCode: svc.code,
            serviceName: svc.name,
            price,
            deliveryDays,
            estimated: false,
          });
        }
      }
    }

    if (quotes.length === 0) {
      return fallbackQuotes("Correios não retornou cotação para este CEP (usando estimativa).");
    }

    return { mode: "CORREIOS_API", quotes };
  } catch (err) {
    return fallbackQuotes(err instanceof Error ? err.message : "Erro ao consultar API dos Correios.");
  }
}
