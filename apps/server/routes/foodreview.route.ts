import { Hono, type Context } from "hono";
import { z } from "zod";
import { apiFailure, apiSuccess } from "@repo/shared/http";
import { DatabaseError } from "../_core/db";
import {
  adminCleanupDeletedReviews,
  adminCreateRestaurant,
  adminDashboard,
  adminDeleteRestaurant,
  adminSetRestaurantStatus,
  adminSetReviewStatus,
  adminStats,
  adminUpdateRestaurant,
  adminUpdateUserRole,
  adminDeleteUser,
  createReview,
  getProfile,
  getRestaurant,
  listRestaurants,
  toggleFavorite,
  updateProfile
} from "../services/foodreview";

export const foodReviewRouter = new Hono();

function unauthorized() {
  return apiFailure("UNAUTHORIZED", "Inicia sesión para continuar");
}

function forbidden() {
  return apiFailure("FORBIDDEN", "Necesitas rol administrador");
}

function databaseStatus(error: DatabaseError) {
  if (error.status === 404) return 404;
  if (error.status === 503) return 503;
  return 502;
}

function handleDatabase(error: unknown, c: Context) {
  if (error instanceof DatabaseError) {
    return c.json(apiFailure(error.code, error.message), databaseStatus(error));
  }
  throw error;
}

const ReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  foodRating: z.number().int().min(1).max(5).nullable().optional(),
  serviceRating: z.number().int().min(1).max(5).nullable().optional(),
  ambianceRating: z.number().int().min(1).max(5).nullable().optional(),
  comment: z.string().trim().min(8).max(1200),
  images: z.array(z.string().trim().min(1)).max(3).optional()
});

const ProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().max(80).optional(),
  avatarUrl: z.string().trim().max(500).optional()
});

const RestaurantSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(1000).optional(),
  address: z.string().trim().min(5).max(200).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  cuisineType: z.string().trim().min(2).max(80).optional(),
  priceRange: z.enum(["€", "€€", "€€€"]).optional(),
  schedule: z.string().trim().min(3).max(120).optional(),
  phone: z.string().trim().min(6).max(40).optional(),
  coverImageUrl: z.string().trim().max(500).optional(),
  status: z.enum(["approved", "pending", "deleted"]).optional()
});

const CreateRestaurantSchema = RestaurantSchema.required({
  name: true,
  description: true,
  address: true,
  city: true,
  cuisineType: true,
  priceRange: true,
  schedule: true,
  phone: true
});

const UserRoleSchema = z.object({ role: z.enum(["user", "admin"]) });
const RestaurantStatusSchema = z.object({ status: z.enum(["approved", "pending", "deleted"]) });

function requireUser(c: Context) {
  return c.var.user;
}

function requireAdmin(c: Context) {
  const user = c.var.user;
  return user?.role === "admin" ? user : null;
}

foodReviewRouter.get("/restaurants", async (c) => {
  const minRatingParam = c.req.query("minRating");
  const minRating = minRatingParam ? Number(minRatingParam) : undefined;
  try {
    const restaurants = await listRestaurants({
      city: c.req.query("city") || undefined,
      cuisine: c.req.query("cuisine") || undefined,
      price: c.req.query("price") || undefined,
      minRating: Number.isFinite(minRating) ? minRating : undefined,
      query: c.req.query("q") || undefined
    });
    return c.json(apiSuccess({ restaurants }), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.get("/restaurants/:id", async (c) => {
  try {
    const payload = await getRestaurant(Number(c.req.param("id")), c.var.user?.id);
    return c.json(apiSuccess(payload), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.post("/restaurants/:id/reviews", async (c) => {
  const user = requireUser(c);
  if (!user) return c.json(unauthorized(), 401);

  const parsed = ReviewSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Revisa la puntuación, comentario y fotos"), 400);

  try {
    const payload = await createReview(user, Number(c.req.param("id")), parsed.data);
    return c.json(apiSuccess(payload), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.post("/restaurants/:id/favorite", async (c) => {
  const user = requireUser(c);
  if (!user) return c.json(unauthorized(), 401);

  try {
    const payload = await toggleFavorite(user, Number(c.req.param("id")));
    return c.json(apiSuccess(payload), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.get("/profile", async (c) => {
  const user = requireUser(c);
  if (!user) return c.json(unauthorized(), 401);

  try {
    return c.json(apiSuccess(await getProfile(user)), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.patch("/profile", async (c) => {
  const user = requireUser(c);
  if (!user) return c.json(unauthorized(), 401);

  const parsed = ProfileSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Nombre, ciudad o avatar no válidos"), 400);

  try {
    return c.json(apiSuccess(await updateProfile(user, parsed.data)), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.get("/admin", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);

  try {
    return c.json(apiSuccess(await adminDashboard()), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});


foodReviewRouter.get("/admin/stats", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);

  try {
    return c.json(apiSuccess(await adminStats()), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.patch("/admin/users/:id/role", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);
  const parsed = UserRoleSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Rol de usuario no válido"), 400);

  try {
    return c.json(apiSuccess(await adminUpdateUserRole(c.req.param("id"), parsed.data.role)), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.delete("/admin/users/:id", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);

  try {
    return c.json(apiSuccess(await adminDeleteUser(c.req.param("id"))), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.post("/admin/restaurants", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);
  const parsed = CreateRestaurantSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Datos del restaurante no válidos"), 400);

  try {
    return c.json(apiSuccess(await adminCreateRestaurant(parsed.data)), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.patch("/admin/restaurants/:id", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);
  const parsed = RestaurantSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Datos del restaurante no válidos"), 400);

  try {
    return c.json(apiSuccess(await adminUpdateRestaurant(Number(c.req.param("id")), parsed.data)), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});


foodReviewRouter.patch("/admin/restaurants/:id/status", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);
  const parsed = RestaurantStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Estado del restaurante no válido"), 400);

  try {
    return c.json(apiSuccess(await adminSetRestaurantStatus(Number(c.req.param("id")), parsed.data.status)), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.delete("/admin/restaurants/:id", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);

  try {
    return c.json(apiSuccess(await adminDeleteRestaurant(Number(c.req.param("id")))), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});


foodReviewRouter.delete("/admin/reviews/deleted", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);

  try {
    return c.json(apiSuccess(await adminCleanupDeletedReviews()), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});

foodReviewRouter.patch("/admin/reviews/:id", async (c) => {
  if (!requireAdmin(c)) return c.json(c.var.user ? forbidden() : unauthorized(), c.var.user ? 403 : 401);
  const parsed = z.object({ status: z.enum(["published", "reported", "deleted"]) }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json(apiFailure("INVALID_INPUT", "Estado de reseña no válido"), 400);

  try {
    return c.json(apiSuccess(await adminSetReviewStatus(Number(c.req.param("id")), parsed.data.status)), 200);
  } catch (error) {
    return handleDatabase(error, c);
  }
});
