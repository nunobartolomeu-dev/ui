import { gated, type GateEnv } from "../gate/gate";

// Dev gate for Cloudflare Pages: a no-op in production (no DEV_USERS there), see gate/gate.ts and kit DESIGN.md.
export const onRequest: PagesFunction<GateEnv> = (ctx) => gated(ctx.request, ctx.env, () => ctx.next());
