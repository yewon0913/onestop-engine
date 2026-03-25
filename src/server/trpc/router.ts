import { router, publicProcedure } from "./init";
import { bizinfoRouter } from "../routers/bizinfo";
import { fundLimitRouter } from "../routers/fund-limit";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return { status: "ok" };
  }),
  bizinfo: bizinfoRouter,
  fundLimit: fundLimitRouter,
});

export type AppRouter = typeof appRouter;
