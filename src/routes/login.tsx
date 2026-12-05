import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/proxmox/auth-context";
import type { ProxmoxTfaChallenge } from "@/lib/proxmox/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ServerCog } from "lucide-react";

const BASE_URL_STORAGE_KEY = "pve.baseUrl";

function readSavedBaseUrl(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(BASE_URL_STORAGE_KEY);
  } catch {
    // localStorage can be unavailable (private mode, disabled storage).
    return null;
  }
}

function persistBaseUrl(url: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (url) window.localStorage.setItem(BASE_URL_STORAGE_KEY, url);
    else window.localStorage.removeItem(BASE_URL_STORAGE_KEY);
  } catch {
    // Ignore quota / private mode errors; the field still works for this session.
  }
}

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { signIn, completeTfa, isAuthenticated, isRestored } = useAuth();
  const [baseUrl, setBaseUrl] = useState("https://192.168.1.10:8006");
  const [remember, setRemember] = useState(true);
  const [username, setUsername] = useState("root");
  const [realm, setRealm] = useState("pam");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [tfa, setTfa] = useState<ProxmoxTfaChallenge | null>(null);
  const [tfaCode, setTfaCode] = useState("");
  const [tfaKind, setTfaKind] = useState<"totp" | "recovery">("totp");

  useEffect(() => {
    const saved = readSavedBaseUrl();
    if (saved) {
      setBaseUrl(saved);
      setRemember(true);
    }
  }, []);

  useEffect(() => {
    if (isRestored && isAuthenticated && typeof window !== "undefined") {
      window.location.replace("/dashboard");
    }
  }, [isAuthenticated, isRestored]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await signIn({ baseUrl, username, realm, password });
      if (r.tfa) {
        setTfa(r.tfa);
        setTfaKind(r.tfa.types.totp ? "totp" : "recovery");
        toast.message("Authentification à deux facteurs requise");
      } else {
        persistBaseUrl(remember ? baseUrl : null);
        toast.success("Connecté à Proxmox");
        if (typeof window !== "undefined") {
          window.location.assign("/dashboard");
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de connexion");
    } finally {
      setLoading(false);
    }
  };

  const onSubmitTfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tfa) return;
    setLoading(true);
    try {
      await completeTfa(tfa, tfaCode.replace(/\s+/g, ""), tfaKind);
      persistBaseUrl(remember ? baseUrl : null);
      toast.success("Connecté à Proxmox");
      if (typeof window !== "undefined") {
        window.location.assign("/dashboard");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Code 2FA invalide");
    } finally {
      setLoading(false);
    }
  };

  if (!isRestored) {
    return (
      <div className="min-h-svh grid place-items-center text-sm text-muted-foreground">
        Restauration de la session…
      </div>
    );
  }

  return (
    <div className="min-h-svh w-full grid place-items-center px-4 py-8 bg-gradient-to-br from-background via-background to-accent/30">
      <Card className="w-full max-w-md border-border/60 shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 grid place-items-center h-12 w-12 rounded-xl bg-primary/15 text-primary">
            <ServerCog className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight">Proxmox Console</CardTitle>
          <CardDescription>
            {tfa
              ? "Saisissez votre code à deux facteurs"
              : "Connectez-vous avec votre compte Proxmox VE"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tfa ? (
            <form onSubmit={onSubmitTfa} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Méthode</Label>
                <Select value={tfaKind} onValueChange={(v) => setTfaKind(v as "totp" | "recovery")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tfa.types.totp && <SelectItem value="totp">TOTP (application)</SelectItem>}
                    {tfa.types.recovery && (
                      <SelectItem value="recovery">Clé de récupération</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tfa">Code</Label>
                <Input
                  id="tfa"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder={tfaKind === "totp" ? "123456" : "xxxx-xxxx"}
                  value={tfaCode}
                  onChange={(e) => setTfaCode(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setTfa(null);
                    setTfaCode("");
                  }}
                >
                  Retour
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "Vérification…" : "Valider"}
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="url">URL du serveur</Label>
                <Input
                  id="url"
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="https://pve.local:8006"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="remember"
                  checked={remember}
                  onCheckedChange={(checked) => {
                    const next = checked === true;
                    setRemember(next);
                    if (!next) persistBaseUrl(null);
                  }}
                />
                <Label
                  htmlFor="remember"
                  className="cursor-pointer text-sm font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Se souvenir de ce serveur
                </Label>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="user">Utilisateur</Label>
                  <Input
                    id="user"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Realm</Label>
                  <Select value={realm} onValueChange={setRealm}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pam">pam</SelectItem>
                      <SelectItem value="pve">pve</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pwd">Mot de passe</Label>
                <Input
                  id="pwd"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Connexion…" : "Se connecter"}
              </Button>
            </form>
          )}
          <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
            Les identifiants sont envoyés directement à votre serveur Proxmox. Le ticket
            d'authentification est conservé en session de votre navigateur.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
