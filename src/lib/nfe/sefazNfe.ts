import https from "node:https";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import tls from "node:tls";

let cachedCaBundle: string[] | null = null;
function getSefazCaBundle(): string[] {
  if (cachedCaBundle) return cachedCaBundle;
  const bundle: string[] = [...tls.rootCertificates];
  const pemPath = path.join(process.cwd(), "src", "lib", "nfe", "icp-brasil-ca.pem");
  try {
    if (fs.existsSync(pemPath)) {
      bundle.push(fs.readFileSync(pemPath, "utf8"));
    }
  } catch {}
  cachedCaBundle = bundle;
  return bundle;
}

export type SefazAmbiente = "homologacao" | "producao";

export interface SefazEndpoints {
  statusServico: string;
  autorizacao: string;
  retAutorizacao: string;
}

const SVRS_ENDPOINTS: Record<SefazAmbiente, SefazEndpoints> = {
  homologacao: {
    statusServico: "https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx",
    autorizacao: "https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx",
    retAutorizacao: "https://nfe-homologacao.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx",
  },
  producao: {
    statusServico: "https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx",
    autorizacao: "https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx",
    retAutorizacao: "https://nfe.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx",
  },
};

const SP_ENDPOINTS: Record<SefazAmbiente, SefazEndpoints> = {
  homologacao: {
    statusServico: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx",
    autorizacao: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx",
    retAutorizacao: "https://homologacao.nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx",
  },
  producao: {
    statusServico: "https://nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx",
    autorizacao: "https://nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx",
    retAutorizacao: "https://nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx",
  },
};

const UF_CODES: Record<string, string> = {
  AC: "12", AL: "27", AP: "16", AM: "13", BA: "29", CE: "23",
  DF: "53", ES: "32", GO: "52", MA: "21", MT: "51", MS: "50",
  MG: "31", PA: "15", PB: "25", PR: "41", PE: "26", PI: "22",
  RJ: "33", RN: "24", RS: "43", RO: "11", RR: "14", SC: "42",
  SP: "35", SE: "28", TO: "17",
};

export function getSefazEndpoints(uf: string, ambiente: SefazAmbiente): SefazEndpoints {
  const upper = uf.toUpperCase();
  if (upper === "SP") return SP_ENDPOINTS[ambiente];
  // DF, RJ, ES, SC, PB, RN, AL, SE, TO, RO, RR, AC, AP, PA, PI, MA use SVRS
  return SVRS_ENDPOINTS[ambiente];
}

export function getUfCode(uf: string): string {
  return UF_CODES[uf.toUpperCase()] ?? "53";
}

function calcMod11(key43: string): string {
  let weight = 2;
  let sum = 0;
  for (let i = key43.length - 1; i >= 0; i--) {
    sum += Number(key43[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const rem = sum % 11;
  const dv = rem === 0 || rem === 1 ? 0 : 11 - rem;
  return String(dv);
}

export function buildChaveAcesso(params: {
  cUF: string;
  aamm: string;
  cnpj: string;
  mod?: string;
  serie: string;
  nNF: string;
  tpEmis?: string;
}): string {
  const cNF = String(crypto.randomInt(10000000, 99999999));
  const key43 =
    params.cUF.padStart(2, "0") +
    params.aamm.padStart(4, "0") +
    params.cnpj.replace(/\D/g, "").padStart(14, "0") +
    (params.mod ?? "55").padStart(2, "0") +
    params.serie.padStart(3, "0") +
    params.nNF.padStart(9, "0") +
    (params.tpEmis ?? "1") +
    cNF;
  return key43 + calcMod11(key43);
}

export async function postSefazSoap(params: {
  url: string;
  soapAction: string;
  xmlEnvelope: string;
  pfxBuffer: Buffer;
  passphrase: string;
}): Promise<{ statusCode: number; body: string }> {
  const parsedUrl = new URL(params.url);

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: parsedUrl.hostname,
        port: 443,
        path: parsedUrl.pathname,
        method: "POST",
        pfx: params.pfxBuffer,
        passphrase: params.passphrase,
        ca: getSefazCaBundle(),
        rejectUnauthorized: true,
        headers: {
          "Content-Type": "application/soap+xml; charset=utf-8",
          "Content-Length": Buffer.byteLength(params.xmlEnvelope, "utf8"),
          SOAPAction: params.soapAction,
        },
        timeout: 15000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            statusCode: res.statusCode ?? 0,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );

    req.on("error", (err) => reject(err));
    req.on("timeout", () => {
      req.destroy(new Error("Timeout ao conectar na SEFAZ (15s)"));
    });
    req.write(params.xmlEnvelope);
    req.end();
  });
}

export async function checkSefazStatus(params: {
  uf: string;
  ambiente: SefazAmbiente;
  pfxBuffer: Buffer;
  passphrase: string;
}): Promise<{ cStat: string; xMotivo: string; raw: string }> {
  const cUF = getUfCode(params.uf);
  const tpAmb = params.ambiente === "producao" ? "1" : "2";
  const endpoints = getSefazEndpoints(params.uf, params.ambiente);

  const envelope = `<?xml version="1.0" encoding="utf-8"?><soap12:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4"><consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>${tpAmb}</tpAmb><cUF>${cUF}</cUF><xServ>STATUS</xServ></consStatServ></nfeDadosMsg></soap12:Body></soap12:Envelope>`;

  const res = await postSefazSoap({
    url: endpoints.statusServico,
    soapAction: "http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4/nfeStatusServicoNF",
    xmlEnvelope: envelope,
    pfxBuffer: params.pfxBuffer,
    passphrase: params.passphrase,
  });

  const cStatMatch = res.body.match(/<cStat>(\d+)<\/cStat>/);
  const xMotivoMatch = res.body.match(/<xMotivo>([^<]+)<\/xMotivo>/);

  return {
    cStat: cStatMatch?.[1] ?? String(res.statusCode),
    xMotivo: xMotivoMatch?.[1] ?? "Resposta recebida da SEFAZ",
    raw: res.body,
  };
}

export interface NfeEmitPayload {
  uf: string;
  ambiente: SefazAmbiente;
  serie: string;
  nNF: string;
  emitente: {
    cnpj: string;
    razaoSocial: string;
    ie: string;
    crt?: string;
    cep: string;
    uf: string;
  };
  destinatario: {
    nome: string;
    cpfCnpj: string;
    email?: string;
    uf: string;
  };
  itens: {
    codigo: string;
    descricao: string;
    ncm: string;
    cfop: string;
    qtd: number;
    valorUnit: number;
  }[];
}

export function buildNfe400Xml(payload: NfeEmitPayload): { chave: string; xml: string } {
  const now = new Date();
  const aamm = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const cUF = getUfCode(payload.uf);
  const tpAmb = payload.ambiente === "producao" ? "1" : "2";

  const chave = buildChaveAcesso({
    cUF,
    aamm,
    cnpj: payload.emitente.cnpj,
    mod: "55",
    serie: payload.serie,
    nNF: payload.nNF,
  });

  const totalProd = payload.itens.reduce((acc, it) => acc + it.qtd * it.valorUnit, 0);
  const detXml = payload.itens
    .map(
      (it, idx) => `<det nItem="${idx + 1}">
        <prod>
          <cProd>${it.codigo}</cProd>
          <cEAN>SEM GTIN</cEAN>
          <xProd>${it.descricao}</xProd>
          <NCM>${it.ncm || "85176299"}</NCM>
          <CFOP>${it.cfop || "5102"}</CFOP>
          <uCom>UN</uCom>
          <qCom>${it.qtd.toFixed(4)}</qCom>
          <vUnCom>${it.valorUnit.toFixed(2)}</vUnCom>
          <vProd>${(it.qtd * it.valorUnit).toFixed(2)}</vProd>
          <cEANTrib>SEM GTIN</cEANTrib>
          <uTrib>UN</uTrib>
          <qTrib>${it.qtd.toFixed(4)}</qTrib>
          <vUnTrib>${it.valorUnit.toFixed(2)}</vUnTrib>
          <indTot>1</indTot>
        </prod>
        <imposto>
          <ICMS><ICMSSN102><orig>0</orig><CSOSN>102</CSOSN></ICMSSN102></ICMS>
        </imposto>
      </det>`
    )
    .join("");

  const destDoc = payload.destinatario.cpfCnpj.replace(/\D/g, "");
  const destDocTag = destDoc.length > 11 ? `<CNPJ>${destDoc}</CNPJ>` : `<CPF>${destDoc}</CPF>`;

  const xml = `<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe versao="4.00" Id="NFe${chave}">
    <ide>
      <cUF>${cUF}</cUF>
      <cNF>${chave.slice(35, 43)}</cNF>
      <natOp>VENDA DE MERCADORIA</natOp>
      <mod>55</mod>
      <serie>${payload.serie}</serie>
      <nNF>${payload.nNF}</nNF>
      <dhEmi>${now.toISOString()}</dhEmi>
      <tpNF>1</tpNF>
      <idDest>1</idDest>
      <tpImp>1</tpImp>
      <tpEmis>1</tpEmis>
      <cDV>${chave.slice(-1)}</cDV>
      <tpAmb>${tpAmb}</tpAmb>
      <finNFe>1</finNFe>
      <indFinal>1</indFinal>
      <indPres>2</indPres>
      <procEmi>0</procEmi>
      <verProc>PlayTechOS-1.0</verProc>
    </ide>
    <emit>
      <CNPJ>${payload.emitente.cnpj.replace(/\D/g, "")}</CNPJ>
      <xNome>${payload.emitente.razaoSocial}</xNome>
      <IE>${payload.emitente.ie.replace(/\D/g, "")}</IE>
      <CRT>${payload.emitente.crt || "1"}</CRT>
    </emit>
    <dest>
      ${destDocTag}
      <xNome>${payload.destinatario.nome}</xNome>
      <indIEDest>9</indIEDest>
    </dest>
    ${detXml}
    <total>
      <ICMSTot>
        <vBC>0.00</vBC><vICMS>0.00</vICMS><vProd>${totalProd.toFixed(2)}</vProd><vNF>${totalProd.toFixed(2)}</vNF>
      </ICMSTot>
    </total>
  </infNFe>
</NFe>`;

  return { chave, xml };
}
