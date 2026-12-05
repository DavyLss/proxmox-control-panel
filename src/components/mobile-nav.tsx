import { Link, useRouterState } from "@tanstack/react-router";
import { Boxes, LayoutDashboard, Plus, Save, Server } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { title: "Vue", url: "/dashboard", icon: LayoutDashboard },
  { title: "Machines", url: "/guests", icon: Boxes },
  { title: "Nœuds", url: "/nodes", icon: Server },
  { title: "Créer", url: "/create", icon: Plus },
  { title: "Backups", url: "/backups", icon: Save },
] as const;

/**
 * Thumb-friendly bottom navigation for phones. The collapsible sidebar stays
 * available on tablets/desktop; on a phone this keeps the five primary
 * destinations one tap away without opening a drawer.
 */
export function MobileNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 shadow-[0_-8px_24px_-16px_rgba(0,0,0,0.8)] backdrop-blur md:hidden pb-safe"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((item) => {
          const active = path === item.url || path.startsWith(item.url + "/");
          return (
            <li key={item.url} className="min-w-0">
              <Link
                to={item.url}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 select-none flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors active:bg-accent/50",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-12 place-items-center rounded-full transition-colors",
                    active && "bg-primary/15",
                  )}
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="w-full truncate text-center">{item.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
