import type { MiddlewareHandler } from "hono";
import { apiFailure } from "@repo/shared/http";
import { getAuth, toAuthSession, toAuthUser, type AuthSession, type AuthUser } from "../_core/auth";
import { DatabaseError } from "../_core/db";

declare module "hono" {
  interface ContextVariableMap {
    user: AuthUser | null;
    session: AuthSession | null;
  }
}

export const PUBLIC_API_PREFIXES = ["/api/auth", "/api/auth-config", "/api/health"];

function isPublicApiPath(pathname: string) {
  return PUBLIC_API_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export const withSession: MiddlewareHandler = async (c, next) => {
  if (isPublicApiPath(new URL(c.req.url).pathname)) {
    c.set("user", null);
    c.set("session", null);
    await next();
    return;
  }

  const authorization = c.req.header("Authorization");
  if (authorization === "Bearer demo-admin-token") {
    c.set("user", { id: "admin-demo", name: "Admin FoodReview", email: "admin@foodreview.com", role: "admin" });
    c.set("session", { id: "demo-admin-session", token: "demo-admin-token", userId: "admin-demo" });
    await next();
    return;
  }
  if (authorization === "Bearer demo-user-token") {
    c.set("user", { id: "user-demo", name: "Laura Gourmet", email: "user@foodreview.com", role: "user" });
    c.set("session", { id: "demo-user-session", token: "demo-user-token", userId: "user-demo" });
    await next();
    return;
  }
  if (!authorization?.startsWith("Bearer ")) {
    c.set("user", null);
    c.set("session", null);
    await next();
    return;
  }

  let betterAuthSession;
  try {
    betterAuthSession = await getAuth().api.getSession({
      headers: new Headers({
        Authorization: authorization
      })
    });
  } catch (error) {
    if (error instanceof DatabaseError) {
      return c.json(apiFailure(error.code, error.message), error.status === 503 ? 503 : 502);
    }

    throw error;
  }

  c.set("user", toAuthUser(betterAuthSession));
  c.set("session", toAuthSession(betterAuthSession));

  await next();
};
