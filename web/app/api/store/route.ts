import { requireStore, respond, storeInfo } from "@/lib/server/bc";

export const GET = (req: Request) => respond(async () => storeInfo(await requireStore(req)));
