import { authRouter } from "./auth-router";
import { kbRouter } from "./kb-router";
import { diagnosisRouter } from "./diagnosis-router";
import { knowledgeMgmtRouter } from "./knowledge-mgmt-router";
import { statsRouter } from "./stats-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  kb: kbRouter,
  diagnosis: diagnosisRouter,
  knowledgeMgmt: knowledgeMgmtRouter,
  stats: statsRouter,
});

export type AppRouter = typeof appRouter;
