/**
 * What the Horizon page knows of the person looking at it, held once and read by two scripts: the page's gate
 * (pages/horizon.astro), which asks the database, and the sign-in card (components/HorizonSignIn.astro), which
 * draws its one button from the answer. A module of its own so the two share one value whichever runs first.
 *
 * Pure: no browser, no request. tests/horizon-on-landing.test.mjs.
 */

export type Cell<T> = {
  get(): T;
  /** Keep a value and tell everyone watching. */
  set(next: T): void;
  /** Called at once with what is held, then on every change. */
  watch(fn: (value: T) => void): void;
};

export function cell<T>(initial: T): Cell<T> {
  let value = initial;
  const watching = new Set<(value: T) => void>();
  return {
    get: () => value,
    set(next) { value = next; watching.forEach((fn) => fn(next)); },
    watch(fn) { watching.add(fn); fn(value); },
  };
}

/**
 * true: Horizon is on for the signed-in account. false: it is not. null: not known, which is a person who is
 * signed out, an answer that has not come yet, or an ask that failed.
 */
export const horizonMember: Cell<boolean | null> = cell<boolean | null>(null);

/** The event the card sends on the document after it signs a person in or out: the gate asks again, the top bar redraws its account entry. */
export const SESSION_EVENT = "verve:session";

/**
 * The event the Horizon page sends on the document once it has kept something new about the account (Horizon is on
 * for it, it holds a horizon): the top bar draws itself again from what was kept (components/SiteHeader.astro).
 */
export const KNOWN_EVENT = "verve:known";

/**
 * What the top bar draws for the person on this browser (31 December 2026, the founder, of the bar a member reads:
 * "my health should become a part of horizon and not a separate tab on top right").
 *
 * An account Horizon is on for has ONE door in the bar, "Horizon", and no "My health" beside it: My health is the
 * other half of the switch inside. Once the member holds a horizon the door opens it; until then it opens the
 * Horizon page, whose questions are for that first visit. Any other signed-in account keeps "My health", its one
 * way in, and its "Horizon" is the page. A stranger has no account entry at all.
 *
 * The bar's own script says this rule again (it runs before the bar paints and can import nothing);
 * tests/member-bar.test.mjs runs the two side by side.
 */
export function barFor(a: { signed: boolean; member: boolean; holds: boolean }, accountPath: string, horizonPath: string): { account: boolean; horizonHref: string } {
  const member = a.signed && a.member;
  return { account: a.signed && !member, horizonHref: member && a.holds ? `${accountPath}/#horizon` : horizonPath };
}

/**
 * Whether the Horizon page shows its five questions: to a member who holds no horizon yet, and to nobody else. They
 * are the way in; a member who has set a horizon is not asked them again (the founder's recording, 31 December
 * 2026). `holds` is null until it is known, and nothing is asked of anyone until then.
 */
export function questionsShown(member: boolean, holds: boolean | null): boolean {
  return member && holds === false;
}

/**
 * What the card's one button says and where it leads, from the answer. A member opens their Horizon; anyone else,
 * and anyone the site does not know about yet, opens My health. Only a plain "no" shows the lines that say Horizon
 * is not on for this account.
 */
export function signedInButton(member: boolean | null, accountPath: string, words: { member: string; other: string }): { label: string; href: string; notOn: boolean } {
  return member === true
    ? { label: words.member, href: `${accountPath}/#horizon`, notOn: false }
    : { label: words.other, href: `${accountPath}/`, notOn: member === false };
}
