import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authClient, clearAuthToken, getDemoSessionUser, isDemoSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listRestaurants, type Restaurant } from "@/lib/foodreview";

const heroImage = "/images/hero_restaurant_3.jpeg";
const categoryImages = [
  { name: "Italiana", image: "/images/cat_italian_2.jpeg" },
  { name: "Japonesa", image: "/images/cat_japanese_3.jpeg" },
  { name: "Mexicana", image: "/images/cat_mexican_4.jpeg" },
  { name: "Española", image: "/images/cat_spanish_2.jpeg" },
  { name: "Americana", image: "/images/cat_american_1.jpeg" }
];

function Stars({ value }: { value: number }) {
  return <span aria-label={`${value} estrellas`} className="text-blue-500">{"★★★★★".slice(0, Math.round(value))}<span className="text-zinc-300">{"★★★★★".slice(Math.round(value))}</span></span>;
}

function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  return (
    <Link to={`/restaurants/${restaurant.id}`} className="group block">
      <Card className="overflow-hidden border-blue-100 bg-white/90 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
        <div className="relative h-48 overflow-hidden">
          <img src={restaurant.coverImageUrl} alt={restaurant.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          <Badge className="absolute left-3 top-3 bg-white/90 text-zinc-900 hover:bg-white">{restaurant.cuisineType}</Badge>
          {restaurant.status === "pending" && <Badge className="absolute right-3 top-3 bg-blue-100 text-blue-800">Pendiente</Badge>}
        </div>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-zinc-950">{restaurant.name}</h3>
              <p className="text-sm text-zinc-500">{restaurant.city} · {restaurant.priceRange}</p>
            </div>
            <div className="rounded-2xl bg-blue-50 px-3 py-2 text-right text-sm font-bold text-blue-700">{restaurant.avgRating.toFixed(1)}</div>
          </div>
          <p className="line-clamp-2 text-sm text-zinc-600">{restaurant.description}</p>
          <div className="flex items-center justify-between text-sm">
            <Stars value={restaurant.avgRating} />
            <span className="text-zinc-500">{restaurant.reviewCount} reseñas</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const demoUser = getDemoSessionUser();
  const sessionUser = demoUser ?? (session?.user as (typeof session extends { user: infer U } ? U : unknown) & { role?: string } | undefined);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: "", city: "Todos", cuisine: "Todos", price: "Todos", minRating: "" });

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    listRestaurants(filters).then((data) => {
      if (mounted) setRestaurants(data.restaurants);
    }).catch((error) => toast.error(error instanceof Error ? error.message : "No se pudieron cargar restaurantes"))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [filters.city, filters.cuisine, filters.price, filters.minRating, filters.q]);

  const cities = useMemo(() => ["Todos", "Madrid", "Barcelona", "Valencia"], []);
  const cuisines = useMemo(() => ["Todos", "Española", "Italiana", "Japonesa", "Mexicana", "Americana", "Mediterránea"], []);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    setFilters((current) => ({ ...current, q: filters.q.trim() }));
  };

  const signOut = async () => {
    if (!isDemoSession()) {
      await authClient.signOut();
    }
    clearAuthToken();
    toast.success("Sesión cerrada");
  };

  return (
    <main className="min-h-screen bg-[#EFF6FF] text-zinc-900">
      {/* @section: top-navigation */}
      <header className="sticky top-0 z-30 border-b border-blue-100 bg-[#EFF6FF]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2 text-2xl font-black tracking-tight"><span className="rounded-2xl bg-[#2563EB] px-2 py-1 text-white">Food</span>Review</Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
            <a href="#explorar">Explorar</a>
            <a href="#categorias">Categorías</a>
            <Link to="/contacto">Contacto</Link>
            {sessionUser && <Link to="/profile">Mi perfil</Link>}
            {sessionUser?.role === "admin" && <Link to="/admin">Admin</Link>}
          </nav>
          <div className="flex items-center gap-2">
            {sessionUser ? <Button variant="outline" onClick={signOut}>Salir</Button> : <Button onClick={() => navigate("/auth")}>Entrar</Button>}
          </div>
        </div>
      </header>

      {/* @section: hero-search */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0"><img src={heroImage} alt="Interior elegante de restaurante" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-r from-zinc-950/85 via-zinc-950/55 to-blue-900/20" /></div>
        <div className="relative mx-auto grid min-h-[620px] max-w-7xl items-center gap-10 px-4 py-20 lg:grid-cols-[1.1fr_.9fr]">
          <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Badge className="mb-5 bg-blue-500/95 text-white hover:bg-blue-500">Reseñas reales · favoritos · fotos</Badge>
            <h1 className="text-5xl font-black leading-tight text-white md:text-7xl">Encuentra el restaurante perfecto antes de reservar.</h1>
            <p className="mt-6 max-w-2xl text-lg text-blue-50">FoodReview combina filtros rápidos, valoraciones por estrellas, fotos de la comunidad y perfiles para guardar tus mesas favoritas.</p>
            <form onSubmit={onSearch} className="mt-8 rounded-[2rem] bg-white p-3 shadow-2xl md:flex">
              <Input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Buscar por nombre, plato o dirección..." className="h-14 border-0 text-base shadow-none focus-visible:ring-0" />
              <Button className="h-14 rounded-2xl bg-[#2563EB] px-8 text-base hover:bg-blue-700">Buscar</Button>
            </form>
          </div>
          <div className="hidden rounded-[2rem] border border-white/20 bg-white/15 p-5 text-white shadow-2xl backdrop-blur md:block">
            <p className="text-sm uppercase tracking-[0.3em] text-blue-100">Flujo MVP</p>
            <ol className="mt-5 space-y-4 text-lg font-semibold">
              <li>1. Regístrate o entra con tu cuenta.</li>
              <li>2. Filtra por ciudad, cocina y puntuación.</li>
              <li>3. Publica una reseña con estrellas y fotos.</li>
              <li>4. La media se recalcula automáticamente.</li>
            </ol>
          </div>
        </div>
      </section>

      {/* @section: category-gallery */}
      <section id="categorias" className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div><p className="font-bold text-[#2563EB]">Categorías populares</p><h2 className="text-3xl font-black md:text-4xl">Sabores para cada plan</h2></div>
          <p className="max-w-xl text-zinc-600">Fotos reales para inspirarte: italiana, japonesa, mexicana, española y americana.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {categoryImages.map((cat, index) => (
            <button key={cat.name} onClick={() => setFilters((current) => ({ ...current, cuisine: cat.name }))} className={`group overflow-hidden rounded-[1.6rem] bg-white shadow-sm ${index === 0 ? "md:col-span-1 md:row-span-2" : ""}`}>
              <div className="h-36 overflow-hidden md:h-44"><img src={cat.image} alt={cat.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /></div>
              <div className="p-4 text-left font-bold">{cat.name}</div>
            </button>
          ))}
        </div>
      </section>

      {/* @section: restaurant-filters */}
      <section id="explorar" className="mx-auto max-w-7xl px-4 pb-20">
        <div className="rounded-[2rem] border border-blue-100 bg-white p-5 shadow-sm">
          <div className="grid gap-4 md:grid-cols-5">
            <div><Label>Ciudad</Label><Select value={filters.city} onValueChange={(v) => setFilters({ ...filters, city: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{cities.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Cocina</Label><Select value={filters.cuisine} onValueChange={(v) => setFilters({ ...filters, cuisine: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{cuisines.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Precio</Label><Select value={filters.price} onValueChange={(v) => setFilters({ ...filters, price: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Todos", "€", "€€", "€€€"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Puntuación mínima</Label><Select value={filters.minRating || "Todos"} onValueChange={(v) => setFilters({ ...filters, minRating: v === "Todos" ? "" : v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Todos", "3", "4", "4.5"].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
            <div className="flex items-end"><Button variant="outline" className="w-full" onClick={() => setFilters({ q: "", city: "Todos", cuisine: "Todos", price: "Todos", minRating: "" })}>Limpiar</Button></div>
          </div>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {loading ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-[1.5rem] bg-blue-100" />) : restaurants.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} />)}
        </div>
      </section>
    </main>
  );
}
