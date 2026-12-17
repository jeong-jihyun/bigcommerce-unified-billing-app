import { productPage, requireStore, respond } from "@/lib/server/bc";

export const GET = (req: Request) =>
  respond(async () => {
    const n = Number(new URL(req.url).searchParams.get("page"));
    return productPage(await requireStore(req), Number.isInteger(n) && n > 0 && n <= 2000 ? n : 1);
  });
