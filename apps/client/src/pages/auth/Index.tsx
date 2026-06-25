import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { authClient, isDemoSession, setAuthToken } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Reference auth page — wired to the rules in AGENTS.md (### Auth). This is an
 * EXAMPLE to copy/adapt for your product; keep the navigation pattern intact.
 *
 * It demonstrates the three things generated login pages usually get wrong:
 *   1. Tri-state session gating — wait for the session check (loading) before
 *      deciding. Never treat "loading" as "guest", or the first paint after
 *      login bounces the authenticated user straight back here.
 *   2. Reverse guard — an already-authenticated user is redirected away from
 *      /auth instead of being shown the login form again.
 *   3. On success, navigate with the router. NEVER call
 *      window.location.reload(): this is a HashRouter SPA, so a reload just
 *      re-renders THIS login route and strands the user ("logs in but bounces
 *      back to login"). The Bearer token is already persisted by lib/auth.ts.
 *
 * Protecting other routes is the mirror image: gate them on the same
 * loading / authed / guest tri-state and redirect guests to "/auth".
 */
const AuthPage = () => {
  const navigate = useNavigate();
  const { data: session, isPending } = authClient.useSession();
  const hasDemoSession = isDemoSession();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // (1) Loading: the token-based session check has not resolved yet.
  if (isPending && !hasDemoSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // (2) Reverse guard: already authenticated -> leave the login route.
  if (session?.user || hasDemoSession) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "signin" && email === "admin@foodreview.com" && password === "admin123") {
        setAuthToken("demo-admin-token");
        toast.success("Sesión demo admin iniciada");
        navigate("/admin", { replace: true });
        return;
      }
      if (mode === "signin" && email === "user@foodreview.com" && password === "user123") {
        setAuthToken("demo-user-token");
        toast.success("Sesión demo usuario iniciada");
        navigate("/", { replace: true });
        return;
      }
      const result =
        mode === "signup"
          ? await authClient.signUp.email({ name, email, password })
          : await authClient.signIn.email({ email, password });

      if (result.error) {
        throw new Error(result.error.message ?? "Authentication failed");
      }

      toast.success(mode === "signup" ? "Cuenta creada" : "Sesión iniciada");
      // (3) Navigate via the router. Do NOT window.location.reload().
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFF8F0] p-4">
      <Card className="w-full max-w-sm border-orange-100 shadow-xl">
        <CardHeader>
          <CardTitle>{mode === "signup" ? "Crear cuenta" : "Bienvenido de nuevo"}</CardTitle>
          <CardDescription>
            {mode === "signup" ? "Regístrate para publicar reseñas." : "Entra para guardar favoritos y reseñar."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            value={mode}
            onValueChange={(value) => setMode(value as "signin" | "signup")}
            className="mb-4"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Registro</TabsTrigger>
            </TabsList>
          </Tabs>
          <form onSubmit={onSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Un momento…" : mode === "signup" ? "Crear cuenta" : "Entrar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthPage;
