import { FormEvent, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { authClient, getDemoSessionUser, isDemoSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getProfile, updateProfile, type Restaurant } from "@/lib/foodreview";

export default function ProfilePage() {
  const { data: session, isPending } = authClient.useSession();
  const demoUser = getDemoSessionUser();
  const sessionUser = demoUser ?? session?.user;
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ name: "", city: "", avatarUrl: "" });

  useEffect(() => {
    if (!sessionUser) return;
    getProfile().then((data) => { setProfile(data); setForm({ name: data.user.name, city: data.user.city, avatarUrl: data.user.avatarUrl }); })
      .catch((error) => toast.error(error instanceof Error ? error.message : "No se pudo cargar el perfil"));
  }, [sessionUser]);

  if (isPending && !isDemoSession()) return <div className="min-h-screen bg-[#FFF8F0] p-8">Cargando...</div>;
  if (!sessionUser) return <Navigate to="/auth" replace />;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const data = await updateProfile(form);
    setProfile(data);
    toast.success("Perfil actualizado");
  };

  return <main className="min-h-screen bg-[#FFF8F0] px-4 py-8"><div className="mx-auto max-w-6xl"><Link to="/" className="font-black text-[#FF6B2B]">← FoodReview</Link><h1 className="mt-6 text-4xl font-black">Mi perfil</h1>
    <div className="mt-8 grid gap-6 lg:grid-cols-[.8fr_1.2fr]"><Card><CardContent className="p-6"><form onSubmit={save} className="space-y-4"><div><Label>Nombre</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div><Label>Ciudad</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div><div><Label>Avatar URL</Label><Input value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} /></div><Button className="bg-[#FF6B2B] hover:bg-orange-600">Guardar perfil</Button></form></CardContent></Card>
    <div className="space-y-6"><section><h2 className="text-2xl font-black">Favoritos</h2><div className="mt-3 grid gap-4 md:grid-cols-2">{profile?.favorites?.map((r: Restaurant) => <Link to={`/restaurants/${r.id}`} key={r.id} className="rounded-2xl bg-white p-4 shadow-sm"><img src={r.coverImageUrl} alt={r.name} className="h-32 w-full rounded-xl object-cover" /><b className="mt-3 block">{r.name}</b><span className="text-sm text-zinc-500">{r.city} · ⭐ {r.avgRating}</span></Link>)}</div></section><section><h2 className="text-2xl font-black">Historial de reseñas</h2><div className="mt-3 space-y-3">{profile?.reviews?.map((r: any) => <div key={r.id} className="rounded-2xl bg-white p-4 shadow-sm"><b>{r.restaurant_name}</b><p className="text-sm text-zinc-600">⭐ {r.rating}/5 — {r.comment}</p></div>)}</div></section></div></div></div></main>;
}
