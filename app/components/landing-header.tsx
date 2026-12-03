"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";

const publicNavigation = [
  { label: "Recursos", href: "#recursos" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Planos", href: "/planos" },
];

export function LandingHeader() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    void Promise.resolve()
      .then(() => {
        if (!active) return;
        const supabase = getSupabaseClient();
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          if (active) setIsAuthenticated(Boolean(session));
        });
        unsubscribe = () => data.subscription.unsubscribe();
        return supabase.auth.getSession().then(({ data: sessionData }) => {
          if (active) setIsAuthenticated(Boolean(sessionData.session));
        });
      })
      .catch(() => {
        if (active) setIsAuthenticated(false);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const primaryHref = isAuthenticated ? "/dashboard" : "/cadastro";
  const primaryLabel = isAuthenticated ? "Acessar Dashboard" : "Começar grátis";
  const accountLabel = isAuthenticated ? "Minha conta" : "Entrar";

  return (
    <header className="landing-header">
      <div className="landing-header-inner">
        <Link
          className="landing-brand"
          href="/"
          aria-label="Aportei, página inicial"
          onClick={() => setIsMenuOpen(false)}
        >
          <span className="landing-brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>APORTEI</span>
        </Link>

        <button
          className="landing-menu-toggle"
          type="button"
          aria-label={isMenuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={isMenuOpen}
          aria-controls="landing-navigation"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav
          className={`landing-navigation${isMenuOpen ? " is-open" : ""}`}
          id="landing-navigation"
          aria-label="Navegação principal"
        >
          <div className="landing-navigation-links">
            {publicNavigation.map((item) => (
              <a
                href={item.href}
                key={item.href}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="landing-navigation-actions">
            <Link
              className="landing-login-link"
              href={isAuthenticated ? "/dashboard" : "/login"}
              onClick={() => setIsMenuOpen(false)}
            >
              {accountLabel}
            </Link>
            <Link
              className="landing-button landing-button-primary"
              href={primaryHref}
              onClick={() => setIsMenuOpen(false)}
            >
              {primaryLabel}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
