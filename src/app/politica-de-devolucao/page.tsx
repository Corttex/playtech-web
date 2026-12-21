import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Devolução, Trocas e Garantia | PlayTech Brasil",
  description:
    "Conheça as regras de devolução, arrependimento (7 dias CDC), trocas e garantia da PlayTech Brasil.",
};

export default function PoliticaDeDevolucaoPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
        <div className="border-b border-gray-200 pb-4">
          <Link href="/" className="text-sm font-semibold text-blue-600 hover:underline">
            ← Voltar para a PlayTech Brasil
          </Link>
          <h1 className="text-3xl font-black tracking-tight mt-3">
            Política de Devolução, Trocas e Garantia
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Última atualização: Dezembro de 2026 • PlayTech Brasil (CNPJ 38.746.064/0001-09)
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">1. Direito de Arrependimento (7 dias)</h2>
          <p>
            Em conformidade com o Art. 49 do Código de Defesa do Consumidor (CDC), você tem até{" "}
            <strong>7 (sete) dias corridos</strong> a partir da data de recebimento do pedido para
            solicitar a devolução por arrependimento ou desistência, com reembolso integral do valor
            pago (incluindo o frete).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">2. Condições do Produto para Devolução</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>O produto deve ser devolvido na embalagem original, com todos os acessórios, cabos e manuais.</li>
            <li>Sem sinais de mau uso, quedas, danos físicos ou violação de lacres de garantia.</li>
            <li>Acompanhado da Nota Fiscal (NF-e / DANFE) ou comprovante de pedido.</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">3. Garantia e Defeito de Fabricação</h2>
          <p>
            Todos os produtos possuem <strong>garantia legal de 90 dias</strong> contra defeitos de
            fabricação, contados a partir da data de entrega. Constatado defeito técnico não decorrente
            de mau uso, realizamos a troca por produto igual/equivalente ou o reembolso integral.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">4. Prazo e Forma de Reembolso</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>PIX:</strong> estorno em até 2 dias úteis após o recebimento e conferência do produto.</li>
            <li><strong>Cartão de Crédito:</strong> solicitação de estorno em até 5 dias úteis (a efetivação depende do fechamento da fatura pela operadora do cartão).</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-gray-700">
          <h2 className="text-lg font-bold text-gray-900">5. Como Solicitar Troca ou Devolução</h2>
          <p>
            Entre em contato informando o número do pedido, CPF e motivo da solicitação (fotos/vídeo em caso de defeito):
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>E-mail:</strong>{" "}<a href="mailto:atendimento@playtechbr.com.br" className="text-blue-600 hover:underline">atendimento@playtechbr.com.br</a></li>
            <li><strong>WhatsApp:</strong>{" "}<a href="https://wa.me/5561996613292" target="_blank" rel="noopener noreferrer" className="text-green-700 hover:underline">(61) 99661-3292</a></li>
            <li><strong>Endereço:</strong> Quadra QE 38 Conjunto G, Lote 19, Guará II, Brasília - DF, CEP 71.070-072</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
