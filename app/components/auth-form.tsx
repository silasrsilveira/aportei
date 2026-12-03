"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";
import { getPostLoginPath } from "@/lib/onboarding";
import { LEGAL_VERSIONS } from "@/lib/legal/versions";

type AuthFormProps = {
  mode: "login" | "signup";
};

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getFriendlyAuthError(error: unknown, mode: AuthFormProps["mode"]) {
  const code =
    typeof error === "object" && error !== null && "code" in error &&
    typeof error.code === "string"
      ? error.code
      : "";

  if (code === "invalid_credentials" || code === "invalid_login_credentials") {
    return "E-mail ou senha incorretos. Confira os dados e tente novamente.";
  }
  if (code === "email_not_confirmed") {
    return "Confirme seu e-mail antes de entrar.";
  }
  if (code === "user_already_exists") {
    return "Este e-mail já possui uma conta. Tente entrar.";
  }
  if (mode === "signup" && code === "weak_password") {
    return "Escolha uma senha mais forte e tente novamente.";
  }
  return mode === "login"
    ? "Não foi possível entrar agora. Confira seus dados e tente novamente."
    : "Não foi possível criar sua conta agora. Tente novamente.";
}

function getConfigurationError(error: unknown) {
  if (error instanceof Error && process.env.NODE_ENV !== "production") {
    return error.message;
  }
  return "Não foi possível conectar ao serviço de autenticação. Tente novamente.";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const { data, error } = await getSupabaseClient().auth.getSession();
        if (error) throw error;

        if (active && data.session) {
          const destination = await getPostLoginPath(data.session.user.id);
          if (active) router.replace(destination);
          return;
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error && error.message.startsWith("Configure ")
              ? getConfigurationError(error)
              : "Não foi possível verificar sua configuração inicial. Tente novamente.",
          );
        }
      }

      if (active) setIsCheckingSession(false);
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    let authenticated = false;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (isSignup && !trimmedName) {
      setErrorMessage("Informe seu nome.");
      return;
    }
    if (!trimmedEmail) {
      setErrorMessage("Informe seu e-mail.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage("Digite um e-mail válido.");
      return;
    }
    if (!password) {
      setErrorMessage("Informe sua senha.");
      return;
    }
    if (isSignup && password.length < 8) {
      setErrorMessage("Sua senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setErrorMessage("A confirmação de senha não corresponde.");
      return;
    }
    if (isSignup && !acceptedTerms) {
      setErrorMessage(
        "Você precisa aceitar os Termos de Uso e a Política de Privacidade para criar sua conta.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              name: trimmedName,
              legal_termos_version: LEGAL_VERSIONS.termos,
              legal_privacidade_version: LEGAL_VERSIONS.privacidade,
              legal_accepted_at: new Date().toISOString(),
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          authenticated = true;
          router.replace(await getPostLoginPath(data.session.user.id));
          return;
        }

        setSuccessMessage(
          "Conta criada! Confira sua caixa de entrada e confirme seu e-mail para continuar.",
        );
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) throw error;
      authenticated = true;
      router.replace(await getPostLoginPath(data.user.id));
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message.startsWith("Configure ")
          ? getConfigurationError(error)
          : authenticated
            ? "Sua sessão foi iniciada, mas não foi possível verificar a configuração da conta. Tente novamente."
            : getFriendlyAuthError(error, mode),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="auth-brand" href="/" aria-label="APORTEI, início">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">aportei<span>.</span></span>
        </Link>

        {isCheckingSession ? (
          <div className="auth-checking" role="status">
            <span className="auth-spinner" />
            <span>Verificando sua sessão...</span>
          </div>
        ) : (
          <>
            <div className="auth-heading">
              <h1 id="auth-title">
                {isSignup ? "Crie sua conta" : "Bem-vindo ao Aportei"}
              </h1>
              <p>Sua carteira. Seus aportes. Sua evolução.</p>
            </div>

            {errorMessage && (
              <p className="auth-message auth-error" role="alert">{errorMessage}</p>
            )}
            {successMessage && (
              <p className="auth-message auth-success" role="status">{successMessage}</p>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {isSignup && (
                <label className="auth-field">
                  <span>Nome</span>
                  <input
                    autoComplete="name"
                    name="name"
                    onChange={(event) => setName(event.target.value)}
                    required
                    type="text"
                    value={name}
                  />
                </label>
              )}
              <label className="auth-field">
                <span>E-mail</span>
                <input
                  autoComplete="email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>
              <label className="auth-field">
                <span>Senha</span>
                <span className="auth-password-wrap">
                  <input
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    name="password"
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    type={isPasswordVisible ? "text" : "password"}
                    value={password}
                  />
                  <button
                    aria-label={isPasswordVisible ? "Ocultar senha" : "Mostrar senha"}
                    className="auth-password-toggle"
                    onClick={() => setIsPasswordVisible((visible) => !visible)}
                    type="button"
                  >
                    {isPasswordVisible ? "Ocultar" : "Mostrar"}
                  </button>
                </span>
              </label>
              {isSignup && (
                <label className="auth-field">
                  <span>Confirmar senha</span>
                  <input
                    autoComplete="new-password"
                    name="confirm-password"
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                    type={isPasswordVisible ? "text" : "password"}
                    value={confirmPassword}
                  />
                </label>
              )}

              {isSignup && (
                <div className={`auth-acceptance${errorMessage && acceptedTerms === false ? " has-error" : ""}`}>
                  <input
                    checked={acceptedTerms}
                    id="accept-terms"
                    onChange={(event) => setAcceptedTerms(event.target.checked)}
                    type="checkbox"
                  />
                  <label htmlFor="accept-terms">
                    Li e concordo com os{" "}
                    <a href="/termos" rel="noopener noreferrer" target="_blank">
                      Termos de Uso
                    </a>{" "}
                    e a{" "}
                    <a href="/privacidade" rel="noopener noreferrer" target="_blank">
                      Política de Privacidade
                    </a>
                    .
                  </label>
                </div>
              )}

              <button className="auth-submit" disabled={isSubmitting} type="submit">
                {isSubmitting
                  ? "Aguarde..."
                  : isSignup
                    ? "Criar minha conta"
                    : "Entrar"}
              </button>
            </form>

            <p className="auth-switch">
              {isSignup ? (
                <>Já tem uma conta? <Link href="/login">Entrar</Link></>
              ) : (
                <>Ainda não tem uma conta? <Link href="/cadastro">Criar conta</Link></>
              )}
            </p>
          </>
        )}
      </section>
    </main>
  );
}
