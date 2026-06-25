import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSent(true);
    setForm({ name: "", email: "", subject: "", message: "" });
    toast.success("Mensaje enviado");
  };

  return (
    <main className="min-h-screen bg-[#EFF6FF] text-zinc-900">
      {/* @section: contact-navigation */}
      <header className="border-b border-blue-100 bg-[#EFF6FF]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2 text-2xl font-black tracking-tight">
            <span className="rounded-2xl bg-[#2563EB] px-2 py-1 text-white">Food</span>Review
          </Link>
          <nav className="flex items-center gap-6 text-sm font-semibold">
            <Link to="/">Inicio</Link>
            <Link to="/contacto" className="text-[#2563EB]">Contacto</Link>
          </nav>
        </div>
      </header>

      {/* @section: contact-hero */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:py-20">
        <div className="space-y-6">
          <p className="font-bold text-[#2563EB]">Contacto FoodReview</p>
          <h1 className="text-5xl font-black leading-tight md:text-6xl">Hablemos de restaurantes, reseñas y soporte.</h1>
          <p className="max-w-2xl text-lg text-zinc-600">¿Tienes dudas sobre tu cuenta, quieres sugerir un restaurante o necesitas ayuda con una reseña? Escríbenos y el equipo de FoodReview te responderá pronto.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <Card className="border-blue-100 bg-white/90"><CardContent className="p-5"><b>Email</b><p className="mt-1 text-zinc-600">soporte@foodreview.com</p></CardContent></Card>
            <Card className="border-blue-100 bg-white/90"><CardContent className="p-5"><b>Teléfono</b><p className="mt-1 text-zinc-600">+34 900 123 456</p></CardContent></Card>
            <Card className="border-blue-100 bg-white/90 sm:col-span-2 lg:col-span-1"><CardContent className="p-5"><b>Dirección</b><p className="mt-1 text-zinc-600">Madrid, España</p></CardContent></Card>
          </div>
        </div>

        {/* @section: contact-form */}
        <Card className="border-blue-100 bg-white shadow-xl">
          <CardContent className="p-6 md:p-8">
            <h2 className="text-3xl font-black">Envíanos un mensaje</h2>
            <p className="mt-2 text-zinc-500">El formulario muestra confirmación visual sin crear datos en backend.</p>
            {sent && <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50 p-4 font-semibold text-blue-700">Mensaje enviado. Gracias por contactar con FoodReview.</div>}
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="name">Nombre</Label><Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
              </div>
              <div className="space-y-1.5"><Label htmlFor="subject">Asunto</Label><Input id="subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required /></div>
              <div className="space-y-1.5"><Label htmlFor="message">Mensaje</Label><Textarea id="message" rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required /></div>
              <Button className="w-full bg-[#2563EB] hover:bg-blue-700">Enviar mensaje</Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
