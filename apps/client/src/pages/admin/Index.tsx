import { FormEvent, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authClient, clearAuthToken, getDemoSessionUser, isDemoSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  adminCleanupDeletedReviews,
  adminCreateRestaurant,
  adminDeleteRestaurant,
  adminDeleteUser,
  adminSetRestaurantStatus,
  adminSetReviewStatus,
  adminUpdateRestaurant,
  adminUpdateUserRole,
  getAdminDashboard,
  getAdminStats,
  type AdminReview,
  type AdminStats,
  type AdminUser,
  type Restaurant
} from "@/lib/foodreview";

type Section = "dashboard" | "users" | "restaurants" | "reviews" | "settings";

type AdminData = { restaurants: Restaurant[]; reviews: AdminReview[]; users: AdminUser[] };

const sections: Array<{ id: Section; label: string; icon: string }> = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "users", label: "Usuarios", icon: "👥" },
  { id: "restaurants", label: "Restaurantes", icon: "🍽️" },
  { id: "reviews", label: "Reseñas", icon: "⭐" },
  { id: "settings", label: "Configuración", icon: "⚙️" }
];

const blankRestaurant = {
  name: "",
  description: "",
  address: "",
  city: "Madrid",
  cuisineType: "Española",
  priceRange: "€€",
  schedule: "Lun-Dom 13:00-23:00",
  phone: "+34 900 000 000",
  coverImageUrl: "/images/restaurant_demo_1.jpeg",
  status: "pending"
};

function statusBadge(status: string) {
  const cls = status === "published" || status === "approved" ? "bg-emerald-100 text-emerald-700" : status === "reported" ? "bg-red-100 text-red-700" : status === "deleted" ? "bg-zinc-200 text-zinc-600" : "bg-amber-100 text-amber-700";
  const text = status === "published" ? "Publicada" : status === "reported" ? "Reportada" : status === "deleted" ? "Eliminada" : status === "approved" ? "Activo" : "Pendiente";
  return <Badge className={cls}>{text}</Badge>;
}

function shortDate(value: string) {
  return new Date(value).toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
}

function StatCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  return <Card className="border-orange-100 bg-white shadow-sm"><CardContent className="p-5"><p className="text-sm font-bold text-zinc-500">{label}</p><div className="mt-3 flex items-end justify-between"><b className="text-3xl text-zinc-950">{value}</b><span className={`h-10 w-10 rounded-2xl ${tone}`} /></div></CardContent></Card>;
}

function BarChart({ days }: { days: { day: string; count: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-sm"><h3 className="font-black">Reseñas últimos 7 días</h3><div className="mt-6 flex h-48 items-end gap-3">{days.map((d) => <div key={d.day} className="flex flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-2xl bg-gradient-to-t from-[#FF6B2B] to-orange-300" style={{ height: `${Math.max(8, (d.count / max) * 160)}px` }} title={`${d.count} reseñas`} /><span className="text-xs text-zinc-500">{shortDate(d.day)}</span></div>)}</div></div>;
}

export default function AdminPage() {
  const navigate = useNavigate();
  const { data: session, isPending } = authClient.useSession();
  const demoUser = getDemoSessionUser();
  const sessionUser = demoUser ?? (session?.user as (typeof session extends { user: infer U } ? U : unknown) & { role?: string; name?: string; email?: string } | undefined);
  const [active, setActive] = useState<Section>("dashboard");
  const [open, setOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [data, setData] = useState<AdminData | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [userQuery, setUserQuery] = useState("");
  const [page, setPage] = useState(1);
  const [cityFilter, setCityFilter] = useState("Todos");
  const [cuisineFilter, setCuisineFilter] = useState("Todos");
  const [reviewFilter, setReviewFilter] = useState("Todos");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(blankRestaurant);

  const load = async () => {
    const [dashboard, statPayload] = await Promise.all([getAdminDashboard(), getAdminStats()]);
    setData(dashboard);
    setStats(statPayload);
  };

  useEffect(() => { if (sessionUser?.role === "admin") load().catch((error) => toast.error(error instanceof Error ? error.message : "No se pudo cargar admin")); }, [sessionUser?.role]);

  if (isPending && !isDemoSession()) return <div className="min-h-screen bg-[#FFF8F0] p-8">Cargando...</div>;
  if (!sessionUser) return <Navigate to="/auth" replace />;
  if (sessionUser.role !== "admin") return <Navigate to="/" replace />;

  const signOut = async () => { if (!isDemoSession()) await authClient.signOut(); clearAuthToken(); toast.success("Sesión cerrada"); navigate("/"); };
  const refresh = async (message: string) => { await load(); toast.success(message); };
  const users = data?.users ?? [];
  const restaurants = data?.restaurants ?? [];
  const reviews = data?.reviews ?? [];
  const filteredUsers = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(userQuery.toLowerCase()));
  const pagedUsers = filteredUsers.slice((page - 1) * 6, page * 6);
  const filteredRestaurants = restaurants.filter((r) => (cityFilter === "Todos" || r.city === cityFilter) && (cuisineFilter === "Todos" || r.cuisineType === cuisineFilter));
  const filteredReviews = reviews.filter((r) => reviewFilter === "Todos" || r.status === reviewFilter);
  const cities = ["Todos", ...Array.from(new Set(restaurants.map((r) => r.city)))];
  const cuisines = ["Todos", ...Array.from(new Set(restaurants.map((r) => r.cuisineType)))];
  const title = sections.find((s) => s.id === active)?.label ?? "Dashboard";

  const submitRestaurant = async (event: FormEvent) => {
    event.preventDefault();
    await adminCreateRestaurant(form);
    setShowModal(false);
    setForm(blankRestaurant);
    await refresh("Restaurante añadido");
  };

  const dashboard = <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total Usuarios" value={stats?.totals.totalUsers ?? 0} tone="bg-orange-100" /><StatCard label="Total Restaurantes" value={stats?.totals.totalRestaurants ?? 0} tone="bg-amber-100" /><StatCard label="Total Reseñas" value={stats?.totals.totalReviews ?? 0} tone="bg-rose-100" /><StatCard label="Reseñas Pendientes" value={stats?.totals.pendingReviews ?? 0} tone="bg-red-100" /></div><div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]"><BarChart days={stats?.reviewDays ?? []} /><Card className="border-orange-100"><CardContent className="p-5"><h3 className="font-black">Top restaurantes</h3><div className="mt-4 space-y-3">{stats?.topRestaurants.map((r, i) => <div key={r.id} className="flex items-center gap-3 rounded-2xl bg-orange-50 p-3"><b className="text-[#FF6B2B]">#{i + 1}</b><img src={r.coverImageUrl} className="h-12 w-14 rounded-xl object-cover" alt={r.name} /><div><b>{r.name}</b><p className="text-sm text-zinc-500">⭐ {r.avgRating} · {r.reviewCount} reseñas</p></div></div>)}</div></CardContent></Card></div><Card className="border-orange-100"><CardContent className="p-5"><h3 className="font-black">Actividad reciente</h3><div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><tbody>{stats?.latestReviews.map((r) => <tr key={r.id} className="border-t"><td className="py-3 font-semibold">{r.userName}</td><td>{r.restaurantName}</td><td>⭐ {r.rating}</td><td>{shortDate(r.createdAt)}</td></tr>)}</tbody></table></div></CardContent></Card></div>;

  const usersView = <Card className="border-orange-100"><CardContent className="p-5"><div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between"><div><h2 className="text-2xl font-black">Usuarios</h2><p className="text-zinc-500">Busca, cambia roles o elimina cuentas demo.</p></div><Input className="max-w-sm" placeholder="Buscar por nombre o email" value={userQuery} onChange={(e) => { setUserQuery(e.target.value); setPage(1); }} /></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-zinc-500"><th>Usuario</th><th>Email</th><th>Ciudad</th><th>Rol</th><th>Registro</th><th>Acciones</th></tr></thead><tbody>{pagedUsers.map((u) => <tr key={u.id} className="border-t"><td className="py-3"><div className="flex items-center gap-3"><img src={u.avatarUrl} className="h-10 w-10 rounded-full" alt={u.name} /><b>{u.name}</b></div></td><td>{u.email}</td><td>{u.city || "—"}</td><td><Badge className={u.role === "admin" ? "bg-[#FF6B2B]" : "bg-zinc-200 text-zinc-700"}>{u.role}</Badge></td><td>{shortDate(u.createdAt)}</td><td><div className="flex gap-2"><Button size="sm" variant="outline" onClick={async () => { await adminUpdateUserRole(u.id, u.role === "admin" ? "user" : "admin"); refresh("Rol actualizado"); }}>Cambiar rol</Button><Button size="sm" variant="destructive" onClick={async () => { await adminDeleteUser(u.id); refresh("Usuario eliminado"); }}>Eliminar</Button></div></td></tr>)}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Anterior</Button><Button variant="outline" disabled={page * 6 >= filteredUsers.length} onClick={() => setPage((p) => p + 1)}>Siguiente</Button></div></CardContent></Card>;

  const restaurantsView = <Card className="border-orange-100"><CardContent className="p-5"><div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"><div><h2 className="text-2xl font-black">Restaurantes</h2><p className="text-zinc-500">Filtra, edita, activa/desactiva o crea locales.</p></div><div className="flex flex-wrap gap-2"><select className="rounded-xl border px-3" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>{cities.map((c) => <option key={c}>{c}</option>)}</select><select className="rounded-xl border px-3" value={cuisineFilter} onChange={(e) => setCuisineFilter(e.target.value)}>{cuisines.map((c) => <option key={c}>{c}</option>)}</select><Button onClick={() => setShowModal(true)} className="bg-[#FF6B2B] hover:bg-orange-600">Añadir restaurante</Button></div></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-zinc-500"><th>Foto</th><th>Nombre</th><th>Ciudad</th><th>Cocina</th><th>Precio</th><th>Rating</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filteredRestaurants.map((r) => <tr key={r.id} className="border-t"><td className="py-3"><img src={r.coverImageUrl} className="h-12 w-16 rounded-xl object-cover" alt={r.name} /></td><td><b>{r.name}</b><p className="max-w-xs truncate text-zinc-500">{r.description}</p></td><td>{r.city}</td><td>{r.cuisineType}</td><td>{r.priceRange}</td><td>⭐ {r.avgRating} ({r.reviewCount})</td><td>{statusBadge(r.status)}</td><td><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={async () => { const name = prompt("Nuevo nombre", r.name); if (name) { await adminUpdateRestaurant(r.id, { name }); refresh("Restaurante editado"); } }}>Editar</Button><Button size="sm" variant="outline" onClick={async () => { await adminSetRestaurantStatus(r.id, r.status === "approved" ? "pending" : "approved"); refresh("Estado actualizado"); }}>{r.status === "approved" ? "Desactivar" : "Activar"}</Button><Button size="sm" variant="destructive" onClick={async () => { await adminDeleteRestaurant(r.id); refresh("Restaurante eliminado"); }}>Eliminar</Button></div></td></tr>)}</tbody></table></div></CardContent></Card>;

  const reviewsView = <Card className="border-orange-100"><CardContent className="p-5"><div className="mb-4 flex items-end justify-between"><div><h2 className="text-2xl font-black">Reseñas</h2><p className="text-zinc-500">Modera publicaciones, reportes y eliminaciones.</p></div><select className="rounded-xl border px-3 py-2" value={reviewFilter} onChange={(e) => setReviewFilter(e.target.value)}><option>Todos</option><option value="published">Publicada</option><option value="reported">Reportada</option><option value="deleted">Eliminada</option></select></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-zinc-500"><th>Usuario</th><th>Restaurante</th><th>Puntuación</th><th>Comentario</th><th>Estado</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>{filteredReviews.map((r) => <tr key={r.id} className="border-t"><td className="py-3 font-semibold">{r.userName}</td><td>{r.restaurantName}</td><td>⭐ {r.rating}</td><td className="max-w-xs truncate">{r.comment}</td><td>{statusBadge(r.status)}</td><td>{shortDate(r.createdAt)}</td><td><div className="flex gap-2"><Button size="sm" variant="outline" onClick={async () => { await adminSetReviewStatus(r.id, "published"); refresh("Reseña aprobada"); }}>Aprobar</Button><Button size="sm" variant="outline" onClick={async () => { await adminSetReviewStatus(r.id, "reported"); refresh("Reseña reportada"); }}>Reportar</Button><Button size="sm" variant="destructive" onClick={async () => { await adminSetReviewStatus(r.id, "deleted"); refresh("Reseña eliminada"); }}>Eliminar</Button></div></td></tr>)}</tbody></table></div></CardContent></Card>;

  const settingsView = <Card className="max-w-3xl border-orange-100"><CardContent className="space-y-5 p-6"><h2 className="text-2xl font-black">Configuración</h2><div className="grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-orange-50 p-4"><Label>Plataforma</Label><b className="block">FoodReview</b></div><div className="rounded-2xl bg-orange-50 p-4"><Label>Versión</Label><b className="block">Admin Dashboard 2.0</b></div><div className="rounded-2xl bg-orange-50 p-4"><Label>Contacto admin</Label><b className="block">admin@foodreview.com</b></div><div className="rounded-2xl bg-orange-50 p-4"><Label>Rol activo</Label><b className="block">{sessionUser.role}</b></div></div><Button variant="destructive" onClick={async () => { await adminCleanupDeletedReviews(); refresh("Reseñas eliminadas limpiadas"); }}>Limpiar reseñas eliminadas</Button></CardContent></Card>;

  const content = active === "dashboard" ? dashboard : active === "users" ? usersView : active === "restaurants" ? restaurantsView : active === "reviews" ? reviewsView : settingsView;

  return <main className="min-h-screen bg-[#FFF8F0] text-zinc-900"><button className="fixed left-4 top-4 z-50 rounded-xl bg-[#FF6B2B] px-3 py-2 text-white shadow lg:hidden" onClick={() => setOpen(!open)}>☰</button><aside className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-orange-100 bg-white shadow-xl transition-all duration-300 lg:translate-x-0 ${isCollapsed ? "lg:w-16 lg:p-3" : "lg:w-[260px] lg:p-5"} ${open ? "w-[260px] translate-x-0 p-5" : "w-[260px] -translate-x-full p-5"}`}><div className="flex items-center justify-between gap-2"><Link to="/" className="flex min-w-0 items-center gap-1 text-2xl font-black"><span className="rounded-xl bg-[#FF6B2B] px-2 py-1 text-white">Food</span><span className={`transition-opacity duration-300 ${isCollapsed ? "lg:hidden" : ""}`}>Review Admin</span></Link><button type="button" className="hidden rounded-xl border border-orange-100 bg-orange-50 px-2 py-1 text-[#FF6B2B] shadow-sm transition hover:bg-orange-100 lg:block" onClick={() => setIsCollapsed((current) => !current)} aria-label={isCollapsed ? "Expandir sidebar" : "Colapsar sidebar"}>{isCollapsed ? "▶" : "◀"}</button></div><nav className="mt-8 space-y-2">{sections.map((s) => <button key={s.id} title={isCollapsed ? s.label : undefined} onClick={() => { setActive(s.id); setOpen(false); }} className={`flex w-full items-center rounded-2xl py-3 font-bold transition-all duration-300 ${isCollapsed ? "lg:justify-center lg:px-0" : "gap-3 px-4 text-left"} ${active === s.id ? "bg-[#FF6B2B] text-white" : "hover:bg-orange-50"}`}><span className="text-lg">{s.icon}</span><span className={`transition-opacity duration-300 ${isCollapsed ? "lg:hidden" : ""}`}>{s.label}</span></button>)}</nav><div className={`mt-auto rounded-3xl bg-orange-50 transition-all duration-300 ${isCollapsed ? "lg:p-2" : "p-4"}`}><div className={`flex items-center gap-3 ${isCollapsed ? "lg:justify-center" : ""}`}><img src={`https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(sessionUser.name ?? "Admin")}`} className="h-11 w-11 rounded-full" alt="Admin" /><div className={isCollapsed ? "lg:hidden" : ""}><b>{sessionUser.name ?? "Admin"}</b><p className="text-sm text-zinc-500">Rol {sessionUser.role}</p></div></div><Button variant="outline" className={`mt-4 w-full ${isCollapsed ? "lg:px-0" : ""}`} onClick={signOut} title={isCollapsed ? "Cerrar sesión" : undefined}>{isCollapsed ? <span className="hidden lg:inline">↪</span> : null}<span className={isCollapsed ? "lg:hidden" : ""}>Cerrar sesión</span></Button></div></aside><section className={`transition-all duration-300 ${isCollapsed ? "lg:pl-16" : "lg:pl-[260px]"}`}><header className="border-b border-orange-100 bg-white/80 px-6 py-5 backdrop-blur lg:px-10"><p className="text-sm font-bold text-[#FF6B2B]">Panel de administración</p><h1 className="text-3xl font-black">{title}</h1></header><div className="p-5 lg:p-10">{content}</div></section>{showModal && <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"><Card className="w-full max-w-2xl"><CardContent className="p-6"><h2 className="text-2xl font-black">Añadir restaurante</h2><form onSubmit={submitRestaurant} className="mt-4 grid gap-3 md:grid-cols-2">{Object.entries(form).map(([key, value]) => <div key={key} className={key === "description" ? "md:col-span-2" : ""}><Label>{key}</Label><Input value={value} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required /></div>)}<div className="flex gap-2 md:col-span-2"><Button className="bg-[#FF6B2B] hover:bg-orange-600">Guardar</Button><Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button></div></form></CardContent></Card></div>}</main>;
}
