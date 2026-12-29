/**
 * The community, as the website points to it.
 *
 * ONE FIXED LINK (the founder, 28 November 2026: "We will add nutrition and eating in the Skool community as daily
 * and weekly posts - that can't be coded in the horizon"; and of the five decisions the same day, "agree to all":
 * one fixed eating link, the same every week). Horizon covers activity. The page says so in one sentence and points
 * to the community for eating.
 *
 * `eatingLink` IS EMPTY UNTIL THE FOUNDER GIVES THE ADDRESS. While it is empty the sentence is drawn without a
 * link, and nothing on the page is a control that goes nowhere. Put the full https address between the quotes; the
 * page draws it as it is and never builds one.
 *
 * tests/five-steps.test.mjs holds the sentence and the rule for the link.
 */
const COMMUNITY = {
  /** The sentence, without its last mark: a full stop follows it alone, a colon when the link follows. */
  eatingLine: "This plan covers activity. Eating is covered in the community",
  /** The words the link is drawn as. */
  eatingLinkWords: "open the community",
  /** The one address. Empty: no link is drawn. */
  eatingLink: "",
};
export default COMMUNITY;

/**
 * Where a person joins: the About page of the community on Skool, "Lead a healthy lifestyle". Horizon comes with
 * membership (the founder, 28 December 2026), so the public Horizon page (../pages/horizon.astro) sends a reader
 * here. It is not the eating link above, which waits for its own address inside the community.
 */
export const COMMUNITY_URL = "https://www.skool.com/evidence-based-fitness-3586/about";

/** The address when it is one the page may draw: https, no spaces. Null for anything else, the empty one among them. */
export const eatingLinkOf = (c: { eatingLink: string } = COMMUNITY): string | null =>
  (/^https:\/\/[^\s"'<>]+$/.test(c.eatingLink) ? c.eatingLink : null);
