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
  mockup: "yohan-kim-cpa";
};

export const clientPreviews: ClientPreview[] = [
  {
    token: "yohan-kim-cpa-dxa5gz64xg",
    clientName: "김요한공인회계사",
    greet: "김요한 회계사님",
    preparedOn: "2026-12-02",
    mockup: "yohan-kim-cpa",
  },
];

export function getClientPreview(token: string): ClientPreview | undefined {
  return clientPreviews.find((p) => p.token === token);
}
