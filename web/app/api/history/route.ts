import type { Applied } from "@/lib/changes";
import { HttpError, requireStore, respond } from "@/lib/server/bc";
import { addHistory, listHistory } from "@/lib/server/history";
import { parseEntry } from "@/lib/server/parse";

export const GET = (req: Request) => respond(async () => ({ log: await listHistory((await requireStore(req)).store) }));

/** 이 기능이 생기기 전, 또는 저장에 실패해 브라우저에만 남은 기록을 올린다. */
export const POST = (req: Request) =>
  respond(async () => {
    const { store } = await requireStore(req);
    const text = await req.text();
    if (text.length > 1_000_000) throw new HttpError(413, "large");
    let raw: unknown = null;
    try { raw = JSON.parse(text)?.log; } catch {}
    if (!Array.isArray(raw) || raw.length > 500) throw new HttpError(400, "bad");
    const rows = raw.map(parseEntry).filter((x): x is Applied => !!x);
    if (rows.length) await addHistory(store, rows);
    return { log: await listHistory(store) };
  });
