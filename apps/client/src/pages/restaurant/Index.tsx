import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { authClient } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { createReview, getRestaurant, toggleFavorite, type Restaurant, type Review } from "@/lib/foodreview";

function Stars({ value, large = false }: { value: number; large?: boolean }) {
  return <span className={`${large ? "text-3xl" : "text-lg"} text-amber-400`}>{"★★★★★".slice(0, Math.round(value))}<span className="text-zinc-300">{"★★★★★".slice(Math.round(value))}</span></span>;
}

export default function RestaurantPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [favorite, setFavorite] = useState(false);
  const [form, setForm] = useState({ rating: 5, foodRating: 5, serviceRating: 5, ambianceRating: 5, comment: "", images: "" });

  const load = () => {
    if (!id) return;
    getRestaurant(Number(id)).then((data) => { setRestaurant(data.restaurant); setReviews(data.reviews); setFavorite(data.favorite); })
      .catch((error) => toast.error(error instanceof Error ? error.message : "No se pudo cargar la ficha"));
  };

  useEffect(load, [id]);

  const submitReview = async (event: FormEvent) => {
    event.preventDefault();
    if (!session?.user) { navigate("/auth"); return; }
    try {
      const images = form.images.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 3);
      const data = await createReview(Number(id), { ...form, rating: Number(form.rating), foodRating: Number(form.foodRating), serviceRating: Number(form.serviceRating), ambianceRating: Number(form.ambianceRating), images });
      setRestaurant(data.restaurant); setReviews(data.reviews); setForm({ rating: 5, foodRating: 5, serviceRating: 5, ambianceRating: 5, comment: "", images: "" });
      toast.success("Reseña publicada y puntuación actualizada");
    } catch (error) { toast.error(error instanceof Error ? error.message : "No se pudo publicar la reseña"); }
  };

  const favoriteClick = async () => {
    if (!session?.user) { navigate("/auth"); return; }
    const data = await toggleFavorite(Number(id));
    setFavorite(data.favorite);
    toast.success(data.favorite ? "Añadido a favoritos" : "Eliminado de favoritos");
  };

  if (!restaurant) return <div className="min-h-screen bg-[#FFF8F0] p-8">Cargando restaurante...</div>;

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name} ${restaurant.address} ${restaurant.city}`)}`;

  return (
    <main className="min-h-screen bg-[#FFF8F0] text-zinc-900">
      {/* @section: restaurant-header */}
      <header className="mx-auto max-w-7xl px-4 py-5"><Link to="/" className="font-black text-[#FF6B2B]">← FoodReview</Link></header>
      <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-14 lg:grid-cols-[1.1fr_.9fr]">
        <div className="overflow-hidden rounded-[2rem] bg-white shadow-xl"><img src={restaurant.coverImageUrl} alt={restaurant.name} className="h-[430px] w-full object-cover" /></div>
        <div className="space-y-5 rounded-[2rem] bg-white p-7 shadow-sm">
          <div className="flex flex-wrap gap-2"><Badge className="bg-orange-100 text-orange-800">{restaurant.cuisineType}</Badge><Badge variant="outline">{restaurant.city}</Badge><Badge variant="outline">{restaurant.priceRange}</Badge></div>
          <h1 className="text-4xl font-black md:text-6xl">{restaurant.name}</h1>
          <p className="text-lg text-zinc-600">{restaurant.description}</p>
          <div className="flex items-center gap-4"><Stars value={restaurant.avgRating} large /><b className="text-3xl">{restaurant.avgRating.toFixed(1)}</b><span className="text-zinc-500">{restaurant.reviewCount} reseñas</span></div>
          <div className="grid gap-3 text-sm text-zinc-700 md:grid-cols-2"><p><b>Dirección:</b> {restaurant.address}</p><p><b>Horario:</b> {restaurant.schedule}</p><p><b>Teléfono:</b> {restaurant.phone}</p><p><b>Estado:</b> {restaurant.status}</p></div>
          <div className="flex flex-wrap gap-3"><Button asChild className="bg-[#FF6B2B] hover:bg-orange-600"><a href={mapsUrl} target="_blank" rel="noreferrer">Abrir mapa</a></Button><Button variant="outline" onClick={favoriteClick}>{favorite ? "★ En favoritos" : "☆ Guardar favorito"}</Button></div>
        </div>
      </section>

      {/* @section: review-form */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-20 lg:grid-cols-[.75fr_1.25fr]">
        <Card className="h-fit border-orange-100"><CardContent className="p-6"><h2 className="text-2xl font-black">Publica tu reseña</h2><p className="mt-1 text-sm text-zinc-500">Puedes añadir hasta 3 URLs de fotos, una por línea.</p>
          <form onSubmit={submitReview} className="mt-5 space-y-4">
            {[["rating","General"],["foodRating","Comida"],["serviceRating","Servicio"],["ambianceRating","Ambiente"]].map(([key,label]) => <div key={key}><Label>{label}</Label><Input type="number" min="1" max="5" value={(form as any)[key]} onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })} /></div>)}
            <div><Label>Comentario</Label><Textarea required minLength={8} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="¿Qué plato recomiendas? ¿Cómo fue el servicio?" /></div>
            <div><Label>Fotos (URLs, máximo 3)</Label><Textarea value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} placeholder="/images/cat_spanish_1.jpeg" /></div>
            <Button className="w-full bg-[#FF6B2B] hover:bg-orange-600">Publicar reseña</Button>
          </form></CardContent></Card>

        {/* @section: reviews-list */}
        <div className="space-y-5"><h2 className="text-3xl font-black">Reseñas de la comunidad</h2>{reviews.map((review) => <Card key={review.id} className="border-orange-100 bg-white"><CardContent className="p-6"><div className="flex items-start justify-between gap-4"><div><h3 className="font-bold">{review.userName}</h3><p className="text-xs text-zinc-500">{new Date(review.createdAt).toLocaleDateString("es-ES")} · {review.status}</p></div><Stars value={review.rating} /></div><p className="mt-4 text-zinc-700">{review.comment}</p><div className="mt-3 flex flex-wrap gap-3 text-sm text-zinc-500"><span>Comida {review.foodRating ?? "-"}/5</span><span>Servicio {review.serviceRating ?? "-"}/5</span><span>Ambiente {review.ambianceRating ?? "-"}/5</span></div>{review.images.length > 0 && <div className="mt-4 grid grid-cols-3 gap-3">{review.images.map((image) => <img key={image} src={image} alt="Foto de reseña" className="h-24 rounded-xl object-cover" />)}</div>}</CardContent></Card>)}</div>
      </section>
    </main>
  );
}
