// Private client previews (proposal + mockup) served at /preview/<token>.
// Not linked anywhere, not in the sitemap, and sent with noindex (see middleware.ts
// and app/layout.tsx) — the unguessable token is what keeps them private.

export type ClientPreview = {
  token: string;
  /** Prospect's business name as it appears in the proposal. */
  clientName: string;
  /** How the proposal addresses them. */
  greet: string;
  /** Date the preview was prepared (YYYY-MM-DD). */
  preparedOn: string;
  /** Key into the proposal/mockup component maps in app/preview/[token]. */
  mockup: string;
};

export const clientPreviews: ClientPreview[] = [
  {
    token: "vineyard-consulting-epcn6mtiol",
    clientName: "Vineyard Consulting",
    greet: "Paul Lee 대표님",
    preparedOn: "2026-12-19",
    mockup: "vineyard-consulting",
  },
];

export function getClientPreview(token: string): ClientPreview | undefined {
  return clientPreviews.find((p) => p.token === token);
}
