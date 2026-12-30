# The Skool community page

Built 17 December 2026 from the founder's approved mock. Admin view, the first row of the left column, **Skool community** (the address is
`/my-health/#settings-skool`). A page of its own, apart from the letter, the list and the team's notes.

| File | What it holds |
|---|---|
| `src/my-health/members/members.ts` | The groups, the line beside each name, and the words for every answer. Pure; `tests/members.test.mjs`. |
| `src/my-health/members/api.ts` | The calls: `members_list`, `member_last_day`, `member_remove` (database), `member-welcome` (function). |
| `src/my-health/views/SkoolCommunity.tsx` | The page: add a member, then Waiting, Active, Leaving, and Left once somebody has. |
| `public/members/your-steps.png` | The picture of the seven steps in the welcome email. The email asks for it at this address: do not move it. |

The server's half is in METTracker: `supabase/migrations/20261217_members_page.sql` and
`supabase/functions/member-welcome`.

## Rules

- **Nothing is switched on from this page.** Sending the email makes a link. Pro and Horizon start when the member uses
  it (`../join.ts`), and not before.
- **Who may open it is the database's decision** (`list_readers`), the same one account that reads the letter's list.
  Its row is in Admin view's left column only (it left Settings on 17 December 2026), and goes if the database says no.
- **A member's link is never sent to this page.** It is in the member's email and nowhere else.
- **The page holds names, addresses and days.** It shows no health figure.
- **Leaving is by hand.** Skool does not tell Verve that somebody cancelled. The founder looks on Skool and sets the
  last day here; access then ends by itself.

## The day Verve is public on Google Play

That day was 30 December 2026; the website's line is set. Two places: `PLAY_STORE_URL` in `src/data/site.ts` (the website) and `PLAY_STORE_URL` in METTracker
`supabase/functions/member-welcome/letter.ts` (the welcome email's Android button), then deploy `member-welcome`.

## Not built

- The page does not know that an email bounced. A member who stays under Waiting turns amber after three days.
