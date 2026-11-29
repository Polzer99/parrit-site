export const RETIRED_JOURNAL_SLUGS = [
  "ai-prospecting-weak-signals", "automated-invoicing-with-ai", "automated-legal-intelligence-for-lawyers",
  "whatsapp-business-agent", "automated-crm-for-smes", "measuring-sap-adoption-with-ai",
  "agent-ia-entreprise", "agent-ia-vs-rpa", "comment-integrer-agent-ia", "comment-deployer-llm-entreprise",
  "rgpd-llm-securite", "claude-code-vs-chatgpt", "claude-code-pour-non-dev", "automatiser-veille-juridique",
  "mcp-anthropic-explication",
] as const;

export const RETIRED_JOURNAL_RENAMES: Readonly<Record<string, string>> = {
  "agent-whatsapp-business-entreprise": "whatsapp-business-agent",
  "crm-automatise-pme-artisans": "automated-crm-for-smes",
  "evaluation-adoption-sap-intelligence-artificielle": "measuring-sap-adoption-with-ai",
  "facturation-automatique-ia-pme": "automated-invoicing-with-ai",
  "prospection-ia-signaux-podcasts-linkedin": "ai-prospecting-weak-signals",
  "veille-juridique-automatisee-avocats": "automated-legal-intelligence-for-lawyers",
};

export const RETIRED_JOURNAL_LEGACY_ROUTES: Readonly<Record<string, readonly string[]>> = {
  blog: ["evaluation-adoption-sap-intelligence-artificielle", "crm-automatise-pme-artisans", "agent-whatsapp-business-entreprise", "veille-juridique-automatisee-avocats", "facturation-automatique-ia-pme", "prospection-ia-signaux-podcasts-linkedin"],
  glossaire: ["agent-ia-entreprise", "agent-ia-vs-rpa", "automatiser-veille-juridique", "claude-code-pour-non-dev", "claude-code-vs-chatgpt", "comment-deployer-llm-entreprise", "comment-integrer-agent-ia", "mcp-anthropic-explication", "rgpd-llm-securite"],
};

export function isRetiredJournalSlug(slug: string): boolean {
  return (RETIRED_JOURNAL_SLUGS as readonly string[]).includes(slug);
}

export function isRetiredJournalPath(pathname: string): boolean {
  const match = pathname.match(/^\/(?:fr\/)?(journal|blog|glossaire|actualite)\/([a-z0-9-]+)\/?$/u);
  if (!match) return false;
  const [, section, slug] = match;
  if (section === "journal") return isRetiredJournalSlug(RETIRED_JOURNAL_RENAMES[slug] ?? slug);
  return (RETIRED_JOURNAL_LEGACY_ROUTES[section] ?? []).includes(slug);
}
