import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "RitmoPro — Treinador Virtual de Corrida Personalizado (12 Semanas)",
  description:
    "Plataforma profissional de treinamento individualizado de corrida de 12 semanas com teste de 3 km, zonas de frequência cardíaca, ritmos personalizados, musculação para corredores e acompanhamento de evolução.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#F3F5F8] text-slate-900 font-sans antialiased selection:bg-orange-500/20 selection:text-orange-900">
        {children}
      </body>
    </html>
  );
}
