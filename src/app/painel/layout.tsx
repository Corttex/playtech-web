import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Painel Administrativo",
  description:
    "PlayTech OS — Central de Gestão, Catálogo, Pedidos, NF-e A1 e Marketplaces da PlayTech Brasil.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "PlayTech OS | Painel Administrativo",
    description:
      "Central de Gestão da PlayTech Brasil: Pedidos, NF-e, Catálogo com IA e Marketplaces.",
    images: [
      {
        url: "https://playtechbr.com.br/og-playtech.png",
        width: 1200,
        height: 630,
        alt: "PlayTech Brasil — Painel Administrativo",
      },
    ],
  },
};

export default function PainelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
