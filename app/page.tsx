import type { Metadata } from "next";
import { LandingPage } from "./components/landing-page";

export const metadata: Metadata = {
  title: "Aportei | Organize sua carteira e planeje seus aportes",
  description:
    "Organize seus investimentos, acompanhe sua carteira, defina metas de alocação e simule seus próximos aportes.",
};

export default function Home() {
  return <LandingPage />;
}
