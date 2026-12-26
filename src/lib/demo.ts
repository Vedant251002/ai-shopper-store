// Public demo mode (DEMO_MODE=1). The owner area stays open to look at, but
// every change there is refused on the server, so visitors can't edit
// products, stock or orders. Shoppers can still browse, chat, sign up and
// place demo orders; those actions are rate-limited instead (see limit.ts).

export const DEMO_BANNER = "Public demo · changes are switched off · data resets daily";
export const DEMO_REFUSAL = "This is a public demo, so changes in the owner area are switched off. Everything else works as it would in a real store, and the demo data resets every day.";

export function isDemoMode() {
  const v = (process.env.DEMO_MODE ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "on";
}

export class DemoModeError extends Error {
  constructor() {
    super(DEMO_REFUSAL);
  }
}

/** Call at the start of every owner-area write. Throws when demo mode is on. */
export function assertOwnerWritesAllowed() {
  if (isDemoMode()) throw new DemoModeError();
}
