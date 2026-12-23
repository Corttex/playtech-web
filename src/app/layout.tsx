import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";
import StructuredData from "@/components/seo/StructuredData";
import TrackingScripts from "@/components/seo/TrackingScripts";
import SmoothScrollProvider from "@/components/animations/SmoothScrollProvider";
import MotionProvider from "@/components/animations/MotionProvider";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://playtechbr.com.br"),
  title: {
    default: "PlayTech Brasil | Tecnologia & Inovação — Loja Oficial",
    template: "%s | PlayTech Brasil",
  },
  description:
    "Loja oficial PlayTech Brasil: Mini Projetor HY320 4K, Game Stick X3 Pro, Áudio Premium Sabala, Smartwatches e Eletrônicos com Nota Fiscal, garantia e envio imediato para todo o Brasil.",
  keywords: [
    "PlayTech Brasil",
    "PlayTech Store",
    "Projetor HY320 4K",
    "Game Stick X3 Pro",
    "Caixa de Som Sabala",
    "Smartwatches",
    "Eletrônicos com Nota Fiscal",
    "Loja de Tecnologia",
  ],
  authors: [{ name: "PlayTech Brasil", url: "https://playtechbr.com.br" }],
  creator: "PlayTech Brasil",
  publisher: "PlayTech Brasil",
  alternates: {
    canonical: "https://playtechbr.com.br",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "https://playtechbr.com.br",
    siteName: "PlayTech Brasil",
    title: "PlayTech Brasil | Tecnologia & Inovação — Loja Oficial",
    description:
      "Projetores 4K, Áudio Premium, Game Sticks e Eletrônicos com Nota Fiscal, garantia e envio imediato. Desconto exclusivo no PIX!",
    images: [
      {
        url: "https://playtechbr.com.br/og-playtech.png",
        secureUrl: "https://playtechbr.com.br/og-playtech.png",
        width: 1200,
        height: 630,
        alt: "PlayTech Brasil — Tecnologia & Inovação — Loja Oficial",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PlayTech Brasil | Tecnologia & Inovação — Loja Oficial",
    description:
      "Projetores 4K, Áudio Premium, Game Sticks e Eletrônicos com Nota Fiscal, garantia e envio imediato.",
    images: ["https://playtechbr.com.br/og-playtech.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const savedTheme = cookieStore.get("playtech_theme")?.value || "light";
  const isDark = savedTheme === "dark";

  return (
    <html lang="pt-BR" className={`${isDark ? "dark" : "light"} ${spaceGrotesk.variable} ${inter.variable}`} style={{ colorScheme: savedTheme }}>
      <body className="min-h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 antialiased selection:bg-blue-600 selection:text-white">
        <StructuredData />
        <TrackingScripts />
        <SmoothScrollProvider />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
