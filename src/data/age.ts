/**
 * Who Verve is for: adults. The privacy policy says 18 and over (India's
 * DPDP Act treats anyone under 18 as a child, which brings parental consent
 * and a ban on tracking); the apps ask the age in their setup wizard and
 * refuse under 18 (METTracker lib/age.ts, the same floor). The website
 * (4 December 2026, the founder: an age check of 18 and above) asks once,
 * as a box, wherever an address or an account is created: the letter box,
 * the sheet box, Create account (the password form and the Apple and Google
 * doors). The words below are the one source, so the box, the stored
 * consent sentence and the footer cannot drift apart.
 */

export const MIN_AGE = 18;

/** The footer's line, on every page. */
export const ADULT_LINE = `Verve is for adults ${MIN_AGE} and over.`;

/** The box's own words: ticked, they are stored beside the consent sentence. */
export const ADULT_CONFIRM = `I am ${MIN_AGE} or over.`;

/** Said when the box is left unticked: nothing is sent, nothing is created. */
export const ADULT_REFUSAL = `${ADULT_LINE} Tick the box to go on; untick it and nothing is sent.`;

/** The sentence stored with an address: the consent line the person saw, then the box's words they ticked. */
export const adultConsent = (consent: string): string => `${consent} ${ADULT_CONFIRM}`;
