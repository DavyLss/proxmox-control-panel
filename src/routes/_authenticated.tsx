import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { useAuth } from "@/lib/proxmox/auth-context";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

function AuthLayout() {
  const { isAuthenticated, isRestored, signOut, ticket } = useAuth();

  useEffect(() => {
    if (isRestored && !isAuthenticated && typeof window !== "undefined") {
      window.location.replace("/login");
    }
  }, [isAuthenticated, isRestored]);

  if (!isRestored) {
    return (
      <div className="min-h-svh grid place-items-center text-sm text-muted-foreground">
        Restauration de la session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-svh grid place-items-center text-sm text-muted-foreground">
        Redirection vers la connexion…
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-svh flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="min-h-14 flex items-center justify-between gap-2 border-b border-border/60 px-3 pt-[env(safe-area-inset-top)] sticky top-0 bg-background/80 backdrop-blur z-10">
            <div className="flex min-w-0 items-center gap-2">
              <SidebarTrigger />
              <span className="text-sm text-muted-foreground hidden truncate sm:inline">
                {ticket?.username} · {ticket?.baseUrl.replace(/^https?:\/\//, "")}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              aria-label="Déconnexion"
              onClick={() => {
                signOut();
                if (typeof window !== "undefined") {
                  window.location.assign("/login");
                }
              }}
            >
              <LogOut className="h-4 w-4 md:mr-1.5" />
              <span className="hidden md:inline">Déconnexion</span>
            </Button>
          </header>
          {/*
           * Extra bottom padding on phones keeps the last row clear of the
           * fixed MobileNav (and the iOS home indicator).
           */}
          <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 pb-24 md:p-6 md:pb-6">
            <Outlet />
          </main>
        </div>
      </div>
      <MobileNav />
    </SidebarProvider>
  );
}
