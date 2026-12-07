import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Confirmação de presença | Nosso casamento",
  description: "Confirme sua presença e a de seus acompanhantes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
