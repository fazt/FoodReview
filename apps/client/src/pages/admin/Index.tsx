import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { authClient, getDemoSessionUser, isDemoSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { adminDeleteRestaurant, adminSetReviewStatus, adminUpdateRestaurant, getAdminDashboard, type Restaurant } from "@/lib/foodreview";

export default function AdminPage() {
  const { data: session, isPending } = authClient.useSession();
  const demoUser = getDemoSessionUser();
  const sessionUser = demoUser ?? (session?.user as (typeof session extends { user: infer U } ? U : unknown) & { role?: string } | undefined);
  const [data, setData] = useState<{ restaurants: Restaurant[]; reviews: any[]; users: any[] } | null>(null);

  const load = () => getAdminDashboard().then(setData).catch((error) => toast.error(error instanceof Error ? error.message : "No se pudo cargar admin"));
  useEffect(() => { if (sessionUser?.role === "admin") load(); }, [sessionUser?.role]);

  if (isPending && !isDemoSession()) return <div className="min-h-screen bg-[#FFF8F0] p-8">Cargando...</div>;
  if (!sessionUser) return <Navigate to="/auth" replace />;
  if (sessionUser.role !== "admin") return <Navigate to="/" replace />;

  const approve = async (r: Restaurant) => { await adminUpdateRestaurant(r.id, { status: "approved" }); toast.success("Restaurante aprobado"); load(); };
  const removeRestaurant = async (r: Restaurant) => { await adminDeleteRestaurant(r.id); toast.success("Restaurante eliminado"); load(); };
  const setReview = async (id: number, status: string) => { await adminSetReviewStatus(id, status); toast.success("Reseña actualizada"); load(); };

  return <main className="min-h-screen bg-[#FFF8F0] px-4 py-8 text-zinc-900"><div className="mx-auto max-w-7xl"><Link to="/" className="font-black text-[#FF6B2B]">← FoodReview</Link><h1 className="mt-6 text-4xl font-black">Panel de administración</h1><p className="mt-2 text-zinc-600">Gestiona restaurantes, modera reseñas y consulta usuarios.</p>
    <section className="mt-8"><h2 className="text-2xl font-black">Restaurantes</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{data?.restaurants.map((r) => <Card key={r.id}><CardContent className="flex gap-4 p-4"><img src={r.coverImageUrl} alt={r.name} className="h-24 w-28 rounded-xl object-cover" /><div className="flex-1"><div className="flex items-center gap-2"><b>{r.name}</b><Badge variant={r.status === "approved" ? "default" : "outline"}>{r.status}</Badge></div><p className="text-sm text-zinc-500">{r.city} · {r.cuisineType} · ⭐ {r.avgRating}</p><div className="mt-3 flex gap-2"><Button size="sm" onClick={() => approve(r)}>Aprobar/guardar</Button><Button size="sm" variant="destructive" onClick={() => removeRestaurant(r)}>Eliminar</Button></div></div></CardContent></Card>)}</div></section>
    <section className="mt-10"><h2 className="text-2xl font-black">Moderación de reseñas</h2><div className="mt-4 space-y-3">{data?.reviews.map((r) => <Card key={r.id}><CardContent className="p-4"><div className="flex flex-col justify-between gap-3 md:flex-row"><div><b>{r.restaurant_name}</b><p className="text-sm text-zinc-600">{r.user_name} · ⭐ {r.rating}/5 · {r.status}</p><p>{r.comment}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setReview(r.id, "reported")}>Reportar</Button><Button size="sm" variant="destructive" onClick={() => setReview(r.id, "deleted")}>Eliminar</Button></div></div></CardContent></Card>)}</div></section>
    <section className="mt-10"><h2 className="text-2xl font-black">Usuarios</h2><div className="mt-4 grid gap-3 md:grid-cols-3">{data?.users.map((u) => <div key={u.id} className="rounded-2xl bg-white p-4 shadow-sm"><b>{u.name}</b><p className="text-sm text-zinc-500">{u.email}</p><Badge className="mt-2">{u.role}</Badge></div>)}</div></section>
  </div></main>;
}
