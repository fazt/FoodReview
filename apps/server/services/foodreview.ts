import { DatabaseError, executeSql } from "../_core/db";

export type RestaurantFilters = {
  city?: string;
  cuisine?: string;
  price?: string;
  minRating?: number;
  query?: string;
};

export type ReviewInput = {
  rating: number;
  foodRating?: number | null;
  serviceRating?: number | null;
  ambianceRating?: number | null;
  comment: string;
  images?: string[];
};

export type RestaurantInput = {
  name: string;
  description: string;
  address: string;
  city: string;
  cuisineType: string;
  priceRange: string;
  schedule: string;
  phone: string;
  coverImageUrl?: string;
  status?: string;
};

type Row = Record<string, unknown>;

function rows(result: Awaited<ReturnType<typeof executeSql>>) {
  return result.rows as Row[];
}

function normalizeRestaurant(row: Row) {
  return {
    id: Number(row.id),
    name: String(row.name),
    description: String(row.description),
    address: String(row.address),
    city: String(row.city),
    cuisineType: String(row.cuisine_type),
    priceRange: String(row.price_range),
    schedule: String(row.schedule),
    phone: String(row.phone),
    coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : "",
    avgRating: Number(row.avg_rating ?? 0),
    reviewCount: Number(row.review_count ?? 0),
    status: String(row.status),
    createdAt: String(row.created_at)
  };
}



function normalizeAdminUser(row: Row) {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    city: row.city ? String(row.city) : "",
    avatarUrl: row.avatar_url ? String(row.avatar_url) : `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(String(row.name || row.email))}`,
    role: String(row.role || "user"),
    createdAt: String(row.created_at)
  };
}

function normalizeAdminReview(row: Row) {
  return {
    id: Number(row.id),
    userId: String(row.user_id),
    restaurantId: Number(row.restaurant_id),
    rating: Number(row.rating),
    comment: String(row.comment),
    status: String(row.status),
    createdAt: String(row.created_at),
    userName: row.user_name ? String(row.user_name) : "Foodie",
    restaurantName: row.restaurant_name ? String(row.restaurant_name) : "Restaurante"
  };
}

function normalizeReview(row: Row) {
  return {
    id: Number(row.id),
    userId: String(row.user_id),
    restaurantId: Number(row.restaurant_id),
    rating: Number(row.rating),
    foodRating: row.food_rating === null ? null : Number(row.food_rating),
    serviceRating: row.service_rating === null ? null : Number(row.service_rating),
    ambianceRating: row.ambiance_rating === null ? null : Number(row.ambiance_rating),
    comment: String(row.comment),
    status: String(row.status),
    createdAt: String(row.created_at),
    userName: row.user_name ? String(row.user_name) : "Foodie",
    userAvatar: row.user_avatar ? String(row.user_avatar) : "",
    images: row.images ? String(row.images).split("||").filter(Boolean) : []
  };
}

export async function ensureUserProfile(user: { id: string; name: string; email: string; role?: string }) {
  const existing = rows(await executeSql("SELECT id FROM users WHERE id = ?", [user.id]))[0];
  if (!existing) {
    await executeSql(
      "INSERT INTO users (id, name, email, password_hash, city, avatar_url, role) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        user.id,
        user.name || "Foodie",
        user.email,
        "better-auth",
        "",
        `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.name || user.email)}`,
        user.role || "user"
      ]
    );
  }
}

export async function listRestaurants(filters: RestaurantFilters) {
  const conditions = ["status IN ('approved', 'pending')"];
  const args: Array<string | number> = [];

  if (filters.city) {
    conditions.push("city = ?");
    args.push(filters.city);
  }
  if (filters.cuisine) {
    conditions.push("cuisine_type = ?");
    args.push(filters.cuisine);
  }
  if (filters.price) {
    conditions.push("price_range = ?");
    args.push(filters.price);
  }
  if (filters.minRating) {
    conditions.push("avg_rating >= ?");
    args.push(filters.minRating);
  }
  if (filters.query) {
    conditions.push("(name LIKE ? OR description LIKE ? OR address LIKE ?)");
    const term = `%${filters.query}%`;
    args.push(term, term, term);
  }

  const result = await executeSql(
    `SELECT * FROM restaurants WHERE ${conditions.join(" AND ")} ORDER BY status = 'pending', avg_rating DESC, review_count DESC, name ASC`,
    args
  );
  return rows(result).map(normalizeRestaurant);
}

export async function getRestaurant(id: number, userId?: string) {
  const restaurant = rows(await executeSql("SELECT * FROM restaurants WHERE id = ?", [id]))[0];
  if (!restaurant) {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Restaurante no encontrado", 404);
  }

  const reviews = rows(
    await executeSql(
      `SELECT r.*, u.name AS user_name, u.avatar_url AS user_avatar,
        (SELECT group_concat(image_url, '||') FROM review_images WHERE review_id = r.id) AS images
       FROM reviews r
       LEFT JOIN users u ON u.id = r.user_id
       WHERE r.restaurant_id = ? AND r.status != 'deleted'
       ORDER BY r.created_at DESC`,
      [id]
    )
  ).map(normalizeReview);

  let favorite = false;
  if (userId) {
    favorite = rows(await executeSql("SELECT id FROM favorites WHERE user_id = ? AND restaurant_id = ?", [userId, id])).length > 0;
  }

  return { restaurant: normalizeRestaurant(restaurant), reviews, favorite };
}

async function recalcRestaurantRating(restaurantId: number) {
  const aggregate = rows(
    await executeSql(
      "SELECT AVG(rating) AS avg_rating, COUNT(*) AS review_count FROM reviews WHERE restaurant_id = ? AND status = 'published'",
      [restaurantId]
    )
  )[0];
  const avg = Number(aggregate?.avg_rating ?? 0);
  const count = Number(aggregate?.review_count ?? 0);
  await executeSql("UPDATE restaurants SET avg_rating = ?, review_count = ? WHERE id = ?", [Number(avg.toFixed(1)), count, restaurantId]);
}

export async function createReview(user: { id: string; name: string; email: string; role?: string }, restaurantId: number, input: ReviewInput) {
  await ensureUserProfile(user);
  const restaurant = rows(await executeSql("SELECT id FROM restaurants WHERE id = ?", [restaurantId]))[0];
  if (!restaurant) {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Restaurante no encontrado", 404);
  }

  const created = await executeSql(
    `INSERT INTO reviews (user_id, restaurant_id, rating, food_rating, service_rating, ambiance_rating, comment, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'published') RETURNING id`,
    [
      user.id,
      restaurantId,
      input.rating,
      input.foodRating ?? null,
      input.serviceRating ?? null,
      input.ambianceRating ?? null,
      input.comment
    ]
  );
  const reviewId = Number(rows(created)[0].id);
  for (const image of (input.images ?? []).slice(0, 3)) {
    await executeSql("INSERT INTO review_images (review_id, image_url) VALUES (?, ?)", [reviewId, image]);
  }
  await recalcRestaurantRating(restaurantId);
  return getRestaurant(restaurantId, user.id);
}

export async function toggleFavorite(user: { id: string; name: string; email: string; role?: string }, restaurantId: number) {
  await ensureUserProfile(user);
  const existing = rows(await executeSql("SELECT id FROM favorites WHERE user_id = ? AND restaurant_id = ?", [user.id, restaurantId]))[0];
  if (existing) {
    await executeSql("DELETE FROM favorites WHERE id = ?", [Number(existing.id)]);
    return { favorite: false };
  }
  await executeSql("INSERT INTO favorites (user_id, restaurant_id) VALUES (?, ?)", [user.id, restaurantId]);
  return { favorite: true };
}

export async function getProfile(user: { id: string; name: string; email: string; role?: string }) {
  await ensureUserProfile(user);
  const profile = rows(await executeSql("SELECT * FROM users WHERE id = ?", [user.id]))[0];
  const reviews = rows(
    await executeSql(
      `SELECT r.*, restaurants.name AS restaurant_name, restaurants.cover_image_url
       FROM reviews r JOIN restaurants ON restaurants.id = r.restaurant_id
       WHERE r.user_id = ? ORDER BY r.created_at DESC`,
      [user.id]
    )
  );
  const favorites = rows(
    await executeSql(
      `SELECT restaurants.* FROM favorites
       JOIN restaurants ON restaurants.id = favorites.restaurant_id
       WHERE favorites.user_id = ? ORDER BY favorites.created_at DESC`,
      [user.id]
    )
  ).map(normalizeRestaurant);

  return {
    user: {
      id: String(profile.id),
      name: String(profile.name),
      email: String(profile.email),
      city: profile.city ? String(profile.city) : "",
      avatarUrl: profile.avatar_url ? String(profile.avatar_url) : "",
      role: String(profile.role || user.role || "user"),
      createdAt: String(profile.created_at)
    },
    reviews,
    favorites
  };
}

export async function updateProfile(user: { id: string; name: string; email: string; role?: string }, input: { name: string; city?: string; avatarUrl?: string }) {
  await ensureUserProfile(user);
  await executeSql("UPDATE users SET name = ?, city = ?, avatar_url = ? WHERE id = ?", [input.name, input.city ?? "", input.avatarUrl ?? "", user.id]);
  return getProfile({ ...user, name: input.name });
}

export async function adminDashboard() {
  const restaurants = rows(await executeSql("SELECT * FROM restaurants ORDER BY created_at DESC")).map(normalizeRestaurant);
  const reviews = rows(
    await executeSql(
      `SELECT r.*, users.name AS user_name, restaurants.name AS restaurant_name
       FROM reviews r LEFT JOIN users ON users.id = r.user_id
       LEFT JOIN restaurants ON restaurants.id = r.restaurant_id
       ORDER BY r.created_at DESC`
    )
  ).map(normalizeAdminReview);
  const users = rows(await executeSql("SELECT id, name, email, city, avatar_url, role, created_at FROM users ORDER BY created_at DESC")).map(normalizeAdminUser);
  return { restaurants, reviews, users };
}

export async function adminStats() {
  const dashboard = await adminDashboard();
  const totalUsers = Number(rows(await executeSql("SELECT COUNT(*) AS total FROM users"))[0]?.total ?? 0);
  const totalRestaurants = Number(rows(await executeSql("SELECT COUNT(*) AS total FROM restaurants WHERE status != 'deleted'"))[0]?.total ?? 0);
  const totalReviews = Number(rows(await executeSql("SELECT COUNT(*) AS total FROM reviews"))[0]?.total ?? 0);
  const pendingReviews = Number(rows(await executeSql("SELECT COUNT(*) AS total FROM reviews WHERE status = 'reported'"))[0]?.total ?? 0);
  const latestReviews = dashboard.reviews.filter((review) => review.status === "published").slice(0, 5);
  const topRestaurants = [...dashboard.restaurants].filter((restaurant) => restaurant.status !== "deleted").sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount).slice(0, 3);
  const reviewDays = rows(
    await executeSql(
      `WITH RECURSIVE days(offset) AS (
        SELECT 6 UNION ALL SELECT offset - 1 FROM days WHERE offset > 0
      )
      SELECT date('now', '-' || offset || ' days') AS day,
        (SELECT COUNT(*) FROM reviews WHERE date(created_at) = date('now', '-' || offset || ' days')) AS count
      FROM days ORDER BY day ASC`
    )
  ).map((row) => ({ day: String(row.day), count: Number(row.count ?? 0) }));

  return {
    totals: { totalUsers, totalRestaurants, totalReviews, pendingReviews },
    latestReviews,
    topRestaurants,
    reviewDays
  };
}

export async function adminUpdateUserRole(id: string, role: "user" | "admin") {
  const existing = rows(await executeSql("SELECT id FROM users WHERE id = ?", [id]))[0];
  if (!existing) throw new DatabaseError("DATABASE_QUERY_FAILED", "Usuario no encontrado", 404);
  await executeSql("UPDATE users SET role = ? WHERE id = ?", [role, id]);
  return rows(await executeSql("SELECT id, name, email, city, avatar_url, role, created_at FROM users WHERE id = ?", [id])).map(normalizeAdminUser)[0];
}

export async function adminDeleteUser(id: string) {
  await executeSql("DELETE FROM favorites WHERE user_id = ?", [id]);
  await executeSql("DELETE FROM users WHERE id = ?", [id]);
  return { id };
}

export async function adminCreateRestaurant(input: RestaurantInput) {
  const created = await executeSql(
    `INSERT INTO restaurants (name, description, address, city, cuisine_type, price_range, schedule, phone, cover_image_url, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [
      input.name,
      input.description,
      input.address,
      input.city,
      input.cuisineType,
      input.priceRange,
      input.schedule,
      input.phone,
      input.coverImageUrl ?? "",
      input.status ?? "pending"
    ]
  );
  return getRestaurant(Number(rows(created)[0].id));
}

export async function adminSetRestaurantStatus(id: number, status: string) {
  const existing = rows(await executeSql("SELECT id FROM restaurants WHERE id = ?", [id]))[0];
  if (!existing) throw new DatabaseError("DATABASE_QUERY_FAILED", "Restaurante no encontrado", 404);
  await executeSql("UPDATE restaurants SET status = ? WHERE id = ?", [status, id]);
  return getRestaurant(id);
}

export async function adminCleanupDeletedReviews() {
  await executeSql("DELETE FROM reviews WHERE status = 'deleted'");
  return { cleaned: true };
}

export async function adminUpdateRestaurant(id: number, input: Partial<RestaurantInput>) {
  const current = rows(await executeSql("SELECT * FROM restaurants WHERE id = ?", [id]))[0];
  if (!current) {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Restaurante no encontrado", 404);
  }
  await executeSql(
    `UPDATE restaurants SET name = ?, description = ?, address = ?, city = ?, cuisine_type = ?, price_range = ?, schedule = ?, phone = ?, cover_image_url = ?, status = ? WHERE id = ?`,
    [
      input.name ?? String(current.name),
      input.description ?? String(current.description),
      input.address ?? String(current.address),
      input.city ?? String(current.city),
      input.cuisineType ?? String(current.cuisine_type),
      input.priceRange ?? String(current.price_range),
      input.schedule ?? String(current.schedule),
      input.phone ?? String(current.phone),
      input.coverImageUrl ?? String(current.cover_image_url ?? ""),
      input.status ?? String(current.status),
      id
    ]
  );
  return getRestaurant(id);
}

export async function adminDeleteRestaurant(id: number) {
  await executeSql("DELETE FROM restaurants WHERE id = ?", [id]);
  return { id };
}

export async function adminSetReviewStatus(id: number, status: string) {
  const review = rows(await executeSql("SELECT restaurant_id FROM reviews WHERE id = ?", [id]))[0];
  if (!review) {
    throw new DatabaseError("DATABASE_QUERY_FAILED", "Reseña no encontrada", 404);
  }
  await executeSql("UPDATE reviews SET status = ? WHERE id = ?", [status, id]);
  await recalcRestaurantRating(Number(review.restaurant_id));
  return { id, status };
}
