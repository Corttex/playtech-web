import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Termos de Uso | PlayTech Brasil",
  description: "Termos e condições gerais de uso e compra na loja oficial PlayTech Brasil.",
};

export default function TermosPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
        <div className="border-b border-gray-200 pb-4">
          <Link href="/" className="text-sm font-semibold text-blue-600 hover:underline">
            ← Voltar para a PlayTech Brasil
          </Link>
          <h1 className="text-3xl font-black tracking-tight mt-3">Termos de Uso</h1>
          <p className="text-sm text-gray-500 mt-1">
            PlayTech Brasil • CNPJ 38.746.064/0001-09
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">1. Pedidos e Disponibilidade</h2>
          <p>
            Os preços e condições apresentados em <strong>playtechbr.com.br</strong> são válidos
            enquanto durarem os estoques. Após a confirmação do pagamento, o pedido é separado e
            enviado com código de rastreio e Nota Fiscal.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">2. Prazos e Entrega</h2>
          <p>
            As entregas são realizadas em todo o Brasil via <strong>Correios (SEDEX e PAC)</strong>.
            Os prazos informados no checkout são estimados e contados em dias úteis a partir da
            postagem após confirmação do pagamento.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">3. Contato Oficial</h2>
          <p>
            E-mail:{" "}
            <a href="mailto:atendimento@playtechbr.com.br" className="text-blue-600 hover:underline">
              atendimento@playtechbr.com.br
            </a>{" "}
            • WhatsApp:{" "}
            <a href="https://wa.me/5561996613292" target="_blank" rel="noopener noreferrer" className="text-green-700 hover:underline">
              (61) 99661-3292
            </a>{" "}
            • Quadra QE 38 Conjunto G, Lote 19, Guará II, Brasília - DF, CEP 71.070-072.
          </p>
        </section>
      </div>
    </main>
  );
}
