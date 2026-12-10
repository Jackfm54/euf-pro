import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  BookOpenText,
  ClipboardList,
  Gem,
  LifeBuoy,
  PenLine,
  ScrollText,
  TrendingUp,
} from "lucide-react";
import type { ReactNode } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { LanguageSelector } from "@/components/LanguageSelector";
import { InstallApp } from "@/components/InstallApp";
import { AccountControl } from "@/components/AccountControl";

const NAV = [
  { to: "/", label: "Inicio", icon: ClipboardList },
  { to: "/sujets", label: "Sujets", icon: BookOpenText },
  { to: "/redaction", label: "Redactar", icon: PenLine },
  { to: "/guide", label: "Ayuda", icon: LifeBuoy },
  { to: "/progres", label: "Progreso", icon: TrendingUp },
  { to: "/regles", label: "Reglas", icon: ScrollText },
] as const;


export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0">
      <header className="app-header sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3 sm:flex sm:justify-between">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <img src="/icons/euf-192.png" alt="ÉUF pro" className="h-10 w-10 shrink-0 rounded-2xl shadow-glow" />
            <span className="min-w-0">
              <span className="block truncate font-display text-lg font-extrabold text-gradient">
                ÉUF pro
              </span>
              <span className="brand-subtitle hidden truncate text-xs text-muted-foreground sm:block">
                 {t("Dissertation critique · Montréal")}
              </span>
            </span>
          </Link>
           <nav className="hidden items-center gap-0 xl:gap-1 lg:flex">
            {NAV.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: to === "/" }}
                activeProps={{ className: "bg-primary-gradient text-primary-foreground shadow-glow hover:text-primary-foreground" }}
                className="rounded-md px-2 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
              >
                 {t(label)}
              </Link>
            ))}
          </nav>
            <div className="flex shrink-0 items-center gap-1">
              <Button asChild variant="premium" size="sm" className="h-9 shrink-0 px-2.5 sm:px-3">
                <Link to="/planes" aria-label={t("Planes")} title={t("Planes")}><Gem className="size-4" /><span className="hidden xl:inline">{t("Planes")}</span></Link>
              </Button>
              <AccountControl /><InstallApp /><LanguageSelector /></div>
        </div>
      </header>

      <main className="app-main mx-auto max-w-6xl px-4 py-8">{children}</main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{t("Herramienta independiente, no afiliada al Ministerio. Las notas de la IA son estimaciones.")}</p>
          <nav className="flex gap-4"><Link to="/confidentialite" className="underline">{t("Privacidad")}</Link><Link to="/conditions" className="underline">{t("Condiciones")}</Link></nav>
        </div>
      </footer>

       <nav className="app-navigation fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="grid grid-cols-6">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              activeProps={{ className: "text-primary" }}
              className="flex flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground"
            >
              <Icon className="h-5 w-5" />
               {t(label)}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
