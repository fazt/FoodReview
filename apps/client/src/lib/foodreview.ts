import { apiFetch } from "@/lib/api";

export type Restaurant = {
  id: number;
  name: string;
  description: string;
  address: string;
  city: string;
  cuisineType: string;
  priceRange: string;
  schedule: string;
  phone: string;
  coverImageUrl: string;
  avgRating: number;
  reviewCount: number;
  status: string;
  createdAt: string;
};

export type Review = {
  id: number;
  userId: string;
  restaurantId: number;
  rating: number;
  foodRating: number | null;
  serviceRating: number | null;
  ambianceRating: number | null;
  comment: string;
  status: string;
  createdAt: string;
  userName: string;
  userAvatar: string;
  restaurantName?: string;
  images: string[];
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  city: string;
  avatarUrl: string;
  role: "user" | "admin";
  createdAt: string;
};

export type AdminReview = {
  id: number;
  userId: string;
  restaurantId: number;
  rating: number;
  comment: string;
  status: string;
  createdAt: string;
  userName: string;
  restaurantName: string;
};

export type AdminStats = {
  totals: {
    totalUsers: number;
    totalRestaurants: number;
    totalReviews: number;
    pendingReviews: number;
  };
  latestReviews: AdminReview[];
  topRestaurants: Restaurant[];
  reviewDays: { day: string; count: number }[];
};

type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: { message: string } };

async function readData<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as ApiResponse<T>;
  if (!payload.ok) throw new Error(payload.error.message);
  return payload.data;
}

export async function listRestaurants(filters: Record<string, string>) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "Todos") params.set(key, value);
  });
  return readData<{ restaurants: Restaurant[] }>(await apiFetch(`/foodreview/restaurants?${params.toString()}`, { auth: false }));
}

export async function getRestaurant(id: number) {
  return readData<{ restaurant: Restaurant; reviews: Review[]; favorite: boolean }>(await apiFetch(`/foodreview/restaurants/${id}`));
}

export async function createReview(id: number, body: Record<string, unknown>) {
  return readData<{ restaurant: Restaurant; reviews: Review[]; favorite: boolean }>(
    await apiFetch(`/foodreview/restaurants/${id}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
  );
}

export async function toggleFavorite(id: number) {
  return readData<{ favorite: boolean }>(
    await apiFetch(`/foodreview/restaurants/${id}/favorite`, { method: "POST" })
  );
}

export async function getProfile() {
  return readData<{ user: any; reviews: any[]; favorites: Restaurant[] }>(await apiFetch("/foodreview/profile"));
}

export async function updateProfile(body: Record<string, string>) {
  return readData<{ user: any; reviews: any[]; favorites: Restaurant[] }>(
    await apiFetch("/foodreview/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
  );
}

export async function getAdminDashboard() {
  return readData<{ restaurants: Restaurant[]; reviews: AdminReview[]; users: AdminUser[] }>(await apiFetch("/foodreview/admin"));
}

export async function getAdminStats() {
  return readData<AdminStats>(await apiFetch("/foodreview/admin/stats"));
}

export async function adminUpdateUserRole(id: string, role: "user" | "admin") {
  return readData<AdminUser>(await apiFetch(`/foodreview/admin/users/${id}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role })
  }));
}

export async function adminDeleteUser(id: string) {
  return readData<{ id: string }>(await apiFetch(`/foodreview/admin/users/${id}`, { method: "DELETE" }));
}

export async function adminCreateRestaurant(body: Partial<Restaurant>) {
  return readData(await apiFetch("/foodreview/admin/restaurants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }));
}

export async function adminUpdateRestaurant(id: number, body: Partial<Restaurant>) {
  return readData(await apiFetch(`/foodreview/admin/restaurants/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }));
}

export async function adminSetRestaurantStatus(id: number, status: string) {
  return readData(await apiFetch(`/foodreview/admin/restaurants/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  }));
}

export async function adminDeleteRestaurant(id: number) {
  return readData(await apiFetch(`/foodreview/admin/restaurants/${id}`, { method: "DELETE" }));
}

export async function adminSetReviewStatus(id: number, status: string) {
  return readData(await apiFetch(`/foodreview/admin/reviews/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  }));
}

export async function adminCleanupDeletedReviews() {
  return readData<{ cleaned: boolean }>(await apiFetch("/foodreview/admin/reviews/deleted", { method: "DELETE" }));
}
