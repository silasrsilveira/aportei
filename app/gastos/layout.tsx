import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Meus Gastos | APORTEI",
  description: "Registre e acompanhe seus gastos diários",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
