import type { Metadata } from "next";
import { Bebas_Neue, DM_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { BotaoTemaFlutuante } from "./components/BotaoTemaFlutuante";
import { CookieAviso } from "./components/CookieAviso";
import { SCRIPT_TEMA } from "@/lib/tema";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Estudee — Questões para Concursos",
  description: "Questões de provas anteriores para concursos públicos, exames e vestibulares.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`h-full antialiased font-sans ${dmSans.variable} ${bebasNeue.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
        <BotaoTemaFlutuante />
        <CookieAviso />
      </body>
    </html>
  );
}
