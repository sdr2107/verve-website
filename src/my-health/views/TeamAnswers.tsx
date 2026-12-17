/**
 * Members' questionnaires, for the Verve team (horizon/teamAnswers.ts): a page of Admin view (views/TesterPanel.tsx
 * AdminPage), never inside a member's own page. Until 17 December 2026 it stood at the foot of the team's Horizon tab.
 */
import { useEffect, useState } from "preact/hooks";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dayMonthLong } from "../horizon/derive.ts";
import { waitingWords } from "../known.ts";
import { loadTeamAnswers, type TeamAnswer } from "../horizon/teamAnswers.ts";

export function TeamAnswers({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<TeamAnswer[] | null | undefined>(undefined);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { let live = true; void loadTeamAnswers(sb as any).then((r) => { if (live) setRows(r); }); return () => { live = false; }; }, []);
  if (rows === undefined) return <p class="m-0 text-[14px] text-text-2">{waitingWords("asking", "")}</p>;
  if (!rows) return <p class="m-0 text-[14px] text-text-2">The answers could not be read just now. Reload the page to try again.</p>;
  return (
    <section class="flex flex-col gap-3" data-team="answers">
      <p class="m-0 text-[13px] leading-snug text-text-2">The questionnaire each member filled in when they set their horizon. Seen by the team only.</p>
      {!rows.length ? <p class="m-0 text-[14px] text-text-2" data-team="none">No member has set a horizon yet.</p> : (
        <ul class="m-0 flex list-none flex-col divide-y divide-border border-t border-border p-0">
          {rows.map((r) => {
            const on = open === r.horizonId;
            return (
              <li key={r.horizonId} class="flex flex-col gap-2 py-3" data-team="row">
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : r.horizonId)} class="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-left">
                  <span class="min-w-0 break-words text-[15px] font-semibold text-text">{r.who}</span>
                  <span class="text-[13px] text-text-2">{r.aim ? `${r.aim} · ` : ""}started {dayMonthLong(r.started)}</span>
                </button>
                {on ? (
                  <dl class="m-0 flex flex-col gap-3" data-team="answers-open">
                    {r.answers.map((a) => (
                      <div key={a.question} class="flex flex-col gap-0.5">
                        <dt class="text-[13px] text-text-2">{a.question}</dt>
                        <dd class="m-0 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-text">{a.answer}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
