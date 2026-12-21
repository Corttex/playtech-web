import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidade (LGPD) | PlayTech Brasil",
  description: "Saiba como a PlayTech Brasil coleta, protege e utiliza seus dados pessoais conforme a LGPD.",
};

export default function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-white text-gray-900 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
        <div className="border-b border-gray-200 pb-4">
          <Link href="/" className="text-sm font-semibold text-blue-600 hover:underline">
            ← Voltar para a PlayTech Brasil
          </Link>
          <h1 className="text-3xl font-black tracking-tight mt-3">
            Política de Privacidade (LGPD)
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            PlayTech Brasil • CNPJ 38.746.064/0001-09 • Lei nº 13.709/2018
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">1. Coleta de Dados</h2>
          <p>
            Coletamos apenas os dados necessários para processar pedidos, emitir Nota Fiscal (NF-e),
            realizar entregas via Correios e prestar suporte: nome completo, CPF/CNPJ, e-mail,
            telefone/WhatsApp e endereço de entrega.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">2. Pagamentos e Segurança</h2>
          <p>
            Os pagamentos são processados em ambiente criptografado (SSL/TLS) pelo gateway{" "}
            <strong>Asaas</strong>. A PlayTech Brasil não armazena números completos de cartão de crédito
            ou códigos de segurança (CVV).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">3. Cookies e Análise</h2>
          <p>
            Utilizamos cookies essenciais para o funcionamento do carrinho e, quando habilitados,
            ferramentas de análise como Google Analytics 4 e Google Tag Manager para melhorar sua
            experiência de compra.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">4. Seus Direitos (LGPD)</h2>
          <p>
            Você pode solicitar acesso, correção ou exclusão dos seus dados pessoais a qualquer momento
            enviando um e-mail para{" "}
            <a href="mailto:atendimento@playtechbr.com.br" className="text-blue-600 hover:underline">
              atendimento@playtechbr.com.br
            </a>.
          </p>
        </section>
      </div>
    </main>
  );
}
