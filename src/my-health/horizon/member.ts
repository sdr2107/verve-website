/**
 * What a founding member of the community is shown, where it differs from the team's own view (the founder,
 * 27 November 2026).
 *
 * A founding member is an account the programme is on for that is not one of Verve's own: the two flags the page
 * already keeps (../known.ts accessFlags; ../state.ts isTester, isTeam). One of the team's accounts previewing as a
 * founding member holds the same two flags (./preview.ts seenFlags), so it is drawn the same way.
 *
 *   THE GUIDE'S PAGE   "for skool we can hide the guide page from the website - we have it in the app for skool users
 *                      - so it would be overview, depth, horizon only". Hidden for a founding member: no tab, no
 *                      strip on the Overview, no "ask the Guide" on In depth, and its address opens the Overview. The
 *                      team and every other account keep it. GUIDE_FOR_FOUNDING turns it back on.
 *   HOW LONG           "6 months and 12 months should be locked with a lock sign for skool founders - that opens up
 *                      after the 12 weeks and once they pay monthly subscription". A member's first horizon is 3
 *                      months; the longer ones are drawn with a lock and one line. Members pay monthly on Skool now, so
 *                      the lock opens on one thing (the founder, 9 December 2026): once one of the member's own horizons
 *                      has reached its date, the next may be 3, 6 or 12 months (hasCompletedHorizon, lengthLocked). The
 *                      line names no price and carries no link. The horizon function decides for itself, from its
 *                      own copy of the 3 months (METTracker supabase/functions/horizon/length.ts: change both
 *                      together). On 9 December 2026 it still refused every longer length to a member; it is taught
 *                      this rule in a pull request of its own, and until then such a Start reads its refusal's words.
 *
 * Pure; tests/member.test.mjs runs it under node. The horizon function does not copy this file.
 */
import { isShownHorizon } from "./access.ts";
import { unfinishedStart } from "./fiveSteps.ts";
import { onTheDate } from "./offer.ts";

export type AccountFlags = { /** The programme is on for the account. */ tester: boolean; /** It is one of Verve's own. */ team: boolean };

/** A founding member: the programme is on, and the account is not the team's. */
export const isFoundingMember = (f: AccountFlags): boolean => f.tester && !f.team;

/** Whether a founding member is shown the Guide's page on the website. Off since 27 November 2026: they have the Guide in the app. */
export const GUIDE_FOR_FOUNDING: boolean = false;
/** Whether the Guide's page, its tab and every way into it are drawn for an account. */
export const guidePageShown = (f: AccountFlags): boolean => GUIDE_FOR_FOUNDING || !isFoundingMember(f);

/**
 * Messages, and the entry that says who can see the page, for a founding member (29 November 2026, the founder:
 * "messaging and sharing need to stay hidden on the website horizon - that feature wont be used for skool at least
 * for now", and "the members view still shows messages and sharing tabs"). Off: neither the Messages tab nor the
 * sidebar's access entry is drawn for a founding member, nor in the team's Member view, and any way into Messages
 * lands on Horizon. The team's Admin view keeps both; an account that is neither is decided by SHARING_FOR_EVERYONE
 * below. Nothing is deleted: true brings them back.
 */
export const MESSAGES_FOR_FOUNDING: boolean = false;
/**
 * Messages and Sharing for an account that is neither the team's nor a member's (the founder, 29 December 2026, on the
 * page of a new account that is not a member: "people tab has messages sharing still actrive - i think we should hide
 * this?", then "yes" to hiding both for everyone except the team). Off: the Messages tab, the sidebar's Sharing entry,
 * Settings › Sharing, and the people menu's "Ask someone to share with you" and "Who can see this page" are drawn for
 * the team's own accounts, and for an account that already holds a share (holdsShare below), so nobody loses the way
 * to read a thread, or to change or stop who sees their page. The Help page's section on sharing goes with it
 * (../../data/help.ts). "Add a person" is not sharing and stays. Nothing is deleted: true brings both back for everyone.
 */
export const SHARING_FOR_EVERYONE: boolean = false;
/** The lists of the page's document (../document.ts) that say a share exists, in either direction, or waits for an answer. */
export type ShareLists = { grants_to_me?: readonly unknown[] | null; sharing?: readonly unknown[] | null; invites?: readonly unknown[] | null; asked?: readonly unknown[] | null; requests?: readonly unknown[] | null };
/**
 * Whether the account already holds a share: a page is shared with it, it shares a page of its own (a share that was
 * stopped still keeps its thread to read), or an invitation or a request is waiting on either side.
 */
export const holdsShare = (d: ShareLists | null | undefined): boolean =>
  !!d && [d.grants_to_me, d.sharing, d.invites, d.asked, d.requests].some((l) => Array.isArray(l) && l.length > 0);
/** `held`: the account already holds a share (holdsShare). A member is decided by the member's switch alone. */
export const messagesTabShown = (f: AccountFlags, held: boolean = false): boolean =>
  isFoundingMember(f) ? MESSAGES_FOR_FOUNDING : f.team || SHARING_FOR_EVERYONE || held;
/**
 * The list of horizons under the Horizon tab in the left column ("Build fitness · 22 Feb", and the link to set one),
 * for a founding member (29 November 2026, the founder: "we do not need one more card below horizon that says build
 * fitness 22 feb - there is only horizon anyways for members as of now"). Off: the Horizon tab alone, which opens the
 * member's one horizon or its set-up. The team's Admin view, and anyone who is not a founding member, keep the list.
 * Nothing is deleted: true brings it back.
 */
export const HORIZON_LIST_FOR_FOUNDING: boolean = false;
export const horizonListShown = (f: AccountFlags): boolean => HORIZON_LIST_FOR_FOUNDING || !isFoundingMember(f);

/**
 * The people an account looks after and the ways to add or share (29 November 2026, the founder: "For member view hide
 * the people under me, and add a person, share and who can see this page - this is not required as of now for skool
 * community - we will roll out these features in the future for skool"). Off, for a founding member and in the team's
 * Member view: the people menu (everyone, "Add a person", "Ask someone to share with you", "Who can see this page"),
 * the My health / Clients switch, and the line under the greeting that says who the page is shared with. The page
 * stays the member's own. The team's Admin view, and anyone who is not a founding member, keep all of it. Nothing is
 * deleted: true brings it back.
 */
export const PEOPLE_FOR_FOUNDING: boolean = false;
export const peopleShown = (f: AccountFlags): boolean => PEOPLE_FOR_FOUNDING || !isFoundingMember(f);

/** Settings › Sharing, and the sidebar's access entry, for a founding member: the same rule, one switch of its own. */
export const SHARING_FOR_FOUNDING: boolean = false;
export const sharingShown = (f: AccountFlags, held: boolean = false): boolean =>
  isFoundingMember(f) ? SHARING_FOR_FOUNDING : f.team || SHARING_FOR_EVERYONE || held;

/**
 * Whether the set-up offers "More choices": the seven-card set-up of 18 November 2026 (views/Programme.tsx
 * ProgrammeSetup) and, from it, "My own targets". Hidden for EVERYONE on 27 November 2026, the team too. The founder
 * pressed it and met "the old page with 7 steps"; asked what a member needs of it, the answer was what the short
 * set-up already holds: how long, the five numbers, the three questions about health, and the Monday email. The day
 * to be ready for, the other goals, who writes the plan (a coach among them), what the page reads, and a diet chart
 * or a watched marker are not asked. His words: "dont delete anything from the codebase - see what we need and hide
 * the rest". All of that code is still here; set this to true to bring the link and the old set-up back.
 */
export const SETUP_MORE_CHOICES: boolean = false;

/** The longest horizon a member sets before they have completed one, in months. The horizon function holds the same figure (length.ts). */
export const FOUNDING_LONGEST_MONTHS = 3;
/**
 * Whether the person has completed a horizon: one of their own has reached its date (./offer.ts onTheDate, so the
 * day is read here as it is read there). Not counted: a horizon whose Start did not finish (./fiveSteps.ts
 * unfinishedStart), and one stopped under the old "Stop this horizon", which the page draws nowhere (./access.ts
 * isShownHorizon). A deleted horizon has no row, so it is not in the list at all.
 */
export type CompletedLike = Parameters<typeof onTheDate>[0] & Parameters<typeof isShownHorizon>[0] & Parameters<typeof unfinishedStart>[0];
export const hasCompletedHorizon = (horizons: readonly CompletedLike[] | null | undefined, today: string): boolean =>
  (horizons ?? []).some((h) => isShownHorizon(h) && !unfinishedStart(h) && onTheDate(h, today));
/**
 * Whether a length is drawn with a lock for this account: a member's longer lengths, until they have completed a
 * horizon (`completedFirst`: hasCompletedHorizon above). Never for anyone who is not a member.
 */
export const lengthLocked = (months: number, founding: boolean, completedFirst: boolean = false): boolean =>
  founding && !completedFirst && months > FOUNDING_LONGEST_MONTHS;
/** The one line under the locked lengths. No price and no link: nothing is paid for on this page. */
export const LENGTH_LOCKED_LINE = "Longer horizons open once you complete your first 12 weeks.";

/**
 * Whether a member may delete a horizon or set another beside it (the founder, 29 November 2026: "User should not be
 * allowed to cancel this horizon or set another one - so we need to remove the set another and delete button").
 * Off: a member is shown neither "Set another horizon" nor Delete. A member with no horizon open still reaches the
 * set-up for one. The team's view keeps both, so a test horizon can be cleared and set again. Since 29 November 2026 the
 * database and the horizon function hold the same rule for a member (the app repo's
 * supabase/migrations/20261129_one_horizon_for_a_member.sql, supabase/functions/horizon/one.ts). Set to true to give
 * members both back on the page; the database and the function would then still refuse them.
 */
export const MEMBER_MAY_END_OR_ADD: boolean = false;
/** Whether "Set another" and Delete are shown: in the team's view, or to everyone while MEMBER_MAY_END_OR_ADD is on. */
export const endOrAddShown = (team: boolean): boolean => team || MEMBER_MAY_END_OR_ADD;
/**
 * Whether Delete is shown in a horizon's Settings: where endOrAddShown, and to its owner for a Start that did not finish
 * (fiveSteps.ts unfinishedStart: a horizon with no aim, whose page says "Delete it in Settings, then set it again").
 * Such a horizon never started, so the database lets its owner delete it, and with it gone the set-up opens again.
 */
export const deleteShown = (a: { team: boolean; unfinished: boolean }): boolean => endOrAddShown(a.team) || a.unfinished;
/** Whether the set-up may be opened beside the horizons there are: always with none open, else only where endOrAddShown. */
export const setupOpens = (a: { team: boolean; openCount: number }): boolean => a.openCount === 0 || endOrAddShown(a.team);
/**
 * The left column's last link under Horizon ("Set another", "Set the next", "Set a horizon"): where a horizon may be
 * set at all, and by the same rule as the page (setupOpens), so a member with one under way is not offered another
 * there either. `team` is the flag the page is drawn for (state.ts isTeam): false in the Member view.
 */
export const newHorizonLink = (a: { settable: boolean; team: boolean; openCount: number }): boolean => a.settable && setupOpens(a);

/**
 * Whether a horizon's "Settings" link is drawn (the founder, 29 November 2026: "The settings page of the horizon at the
 * bottom ... asks the user to email me - if thats the only thing there we can bring it out from the settings to the
 * horizon card at the bottom"). For a member Settings held one thing, the Monday email's switch, which now sits at the
 * foot of the Horizon card. The link stays for the team's Admin view (Delete is there), for an owner whose Start did
 * not finish (the page tells them to delete it in Settings), and wherever Settings holds a week to pause (an older
 * horizon, on an account the programme is on for). Off: hidden, not deleted; true brings it back for everyone.
 */
export const SETTINGS_LINK_FOR_MEMBERS: boolean = false;
export type SettingsHolds = { team: boolean; unfinished: boolean; /** Settings offers a week to pause. */ pause?: boolean };
export const settingsLinkShown = (a: SettingsHolds): boolean => SETTINGS_LINK_FOR_MEMBERS || a.team || a.unfinished || !!a.pause;
/** Whether the Monday email's switch is drawn at the foot of the Horizon card: for the owner, wherever the Settings link that held it is not. */
export const emailAtFoot = (a: SettingsHolds & { owner: boolean }): boolean => a.owner && !settingsLinkShown(a);
