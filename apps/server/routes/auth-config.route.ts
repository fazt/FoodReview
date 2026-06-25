import { Hono } from "hono";
import { apiSuccess } from "@repo/shared/http";
import { enabledSocialProviders } from "../_core/auth";

export const authConfigRouter = new Hono();

authConfigRouter.get("/", (c) => {
  return c.json(
    apiSuccess({
      socialProviders: enabledSocialProviders
    })
  );
});
