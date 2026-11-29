export const RETIRED_JOURNAL_SLUGS = [
  "ai-prospecting-weak-signals", "automated-invoicing-with-ai", "automated-legal-intelligence-for-lawyers",
  "whatsapp-business-agent", "automated-crm-for-smes", "measuring-sap-adoption-with-ai",
  "agent-ia-entreprise", "agent-ia-vs-rpa", "comment-integrer-agent-ia", "comment-deployer-llm-entreprise",
  "rgpd-llm-securite", "claude-code-vs-chatgpt", "claude-code-pour-non-dev", "automatiser-veille-juridique",
  "mcp-anthropic-explication",
] as const;

export function isRetiredJournalSlug(slug: string): boolean {
  return (RETIRED_JOURNAL_SLUGS as readonly string[]).includes(slug);
}
