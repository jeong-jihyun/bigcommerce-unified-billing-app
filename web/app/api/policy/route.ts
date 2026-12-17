import { parsePatch, patchPolicy } from "@/lib/policy";
import { HttpError, readBody, requireStore, respond } from "@/lib/server/bc";
import { readState, savePolicy } from "@/lib/server/conf";

export const POST = (req: Request) =>
  respond(async () => {
    const s = await requireStore(req);
    if (!s.owner) throw new HttpError(403, "role");
    const patch = parsePatch(await readBody(req));
    if (!patch) throw new HttpError(400, "bad");
    const policy = patchPolicy((await readState(s)).policy, patch);
    await savePolicy(s.store, policy);
    return { policy };
  });
