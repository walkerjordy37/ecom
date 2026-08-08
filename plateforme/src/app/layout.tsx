import type { Metadata } from "next";
import { Fraunces, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import PointerGlow from "@/components/decorative/PointerGlow";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Afrique Commerce OS — Votre commerce, en pleine lumière.",
  description:
    "Une boutique en ligne en quelques minutes. Du commerce dispersé au commerce connecté.",
  keywords: [
    "boutique en ligne",
    "commerce africain",
    "commande WhatsApp",
    "e-commerce Afrique",
    "catalogue digital",
  ],
  openGraph: {
    title: "Afrique Commerce OS — Votre commerce, en pleine lumière.",
    description: "Du commerce dispersé au commerce connecté. Une boutique en ligne en quelques minutes.",
    type: "website",
    locale: "fr_FR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${fraunces.variable} ${instrumentSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased">
        {children}
        <PointerGlow />
      </body>
    </html>
  );
}
