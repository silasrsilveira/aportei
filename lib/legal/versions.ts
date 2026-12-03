export const LEGAL_VERSIONS = {
  termos: "2026-12-03",
  privacidade: "2026-12-03",
} as const;

export type LegalType = keyof typeof LEGAL_VERSIONS;

export function formatVersionDate(version: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(version)) return version;
  const [year, month, day] = version.split("-");
  return new Date(`${year}-${month}-${day}T00:00:00Z`).toLocaleDateString("pt-BR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatAcceptanceDate(isoString: string): {
  date: string;
  time: string;
} {
  const date = new Date(isoString);
  return {
    date: date.toLocaleDateString("pt-BR"),
    time: date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export function getCurrentLegalVersionText(): string {
  return formatVersionDate(LEGAL_VERSIONS.termos);
}
