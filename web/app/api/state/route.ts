import type { Applied, Draft } from "@/lib/changes";
import { readBody, requireStore, respond } from "@/lib/server/bc";
import { putDrafts, readState } from "@/lib/server/conf";
import { addHistory, listHistory } from "@/lib/server/history";
import { parseDraft, parseEntry } from "@/lib/server/parse";
import type { Session } from "@/lib/server/crypto";

const all = async (s: Session) => {
  const [state, log] = await Promise.all([readState(s), listHistory(s.store)]);
  return { ...state, log };
};
export const GET = (req: Request) => respond(async () => all(await requireStore(req)));

/** 이 기능이 생기기 전, 또는 저장에 실패해 브라우저에만 남은 기록을 올린다. */
export const POST = (req: Request) =>
  respond(async () => {
    const s = await requireStore(req);
    const body = await readBody(req);
    const pick = <X>(v: unknown, parse: (x: Record<string, unknown>) => X | null) => (Array.isArray(v) ? v.slice(0, 500).map(parse).filter((x): x is Awaited<X> & NonNullable<X> => !!x) : []);
    const log = pick<Applied>(body.log, parseEntry), drafts = pick<Draft>(body.drafts, parseDraft);
    if (log.length) await addHistory(s.store, log);
    if (drafts.length) await putDrafts(s.store, drafts.map((d) => ({ ...d, by: s.user })));
    return all(s);
  });
