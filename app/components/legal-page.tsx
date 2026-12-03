"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import type { LegalType } from "@/lib/legal/versions";

type LegalPageProps = {
  title: string;
  lastUpdated: string;
  version?: string;
  legalType?: LegalType;
  children: ReactNode;
};

export function LegalPage({ title, lastUpdated, children }: LegalPageProps) {
  return (
    <main className="legal-page">
      <header className="legal-header">
        <div className="legal-header-content">
          <Link className="auth-brand legal-brand" href="/" aria-label="APORTEI, início">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">aportei<span>.</span></span>
          </Link>
          <Link className="legal-back" href="/">
            ← Voltar
          </Link>
        </div>
      </header>

      <article className="legal-content">
        <div className="legal-wrapper">
          <div className="legal-heading">
            <h1>{title}</h1>
            <p className="legal-updated">Última atualização: {lastUpdated}</p>
          </div>

          <div className="legal-body">
            {children}
          </div>
        </div>
      </article>

      <footer className="legal-footer">
        <p>
          © 2024–2026 Aportei. Todos os direitos reservados.
        </p>
      </footer>
    </main>
  );
}
