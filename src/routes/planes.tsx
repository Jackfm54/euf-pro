import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, Check, CheckCircle2, CreditCard, GraduationCap, Info, Mail } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { PRIVACY_CONTACT } from "@/lib/legal";
import { PLAN_TIERS, PLAN_CURRENCY, type PaidTier } from "@/lib/plans";
import { getAccount } from "@/lib/account.functions";
import { createStripeCheckout, upgradeToSilver } from "@/lib/stripe.functions";

type PlanSearch = { pago?: "exito" | "cancelado" };

export const Route = createFileRoute("/planes")({
  validateSearch: (search: Record<string, unknown>): PlanSearch => ({
    ...(search["pago"] === "exito" || search["pago"] === "cancelado" ? { pago: search["pago"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Forfaits Étudiant, Silver et Sprint | ÉUF pro" },
      { name: "description", content: "Étudiant à 15 CAD, Silver à 30 CAD par mois et Sprint ÉUF à 50 CAD pour 120 consultations pendant 60 jours." },
      { property: "og:title", content: "Forfaits ÉUF | ÉUF pro" },
      { property: "og:description", content: "Une évaluation gratuite, deux abonnements mensuels résiliables et un Sprint de 60 jours sans renouvellement." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlansPage,
});

function PlansPage() {
  const { t, locale } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const checkoutFn = useServerFn(createStripeCheckout);
  const upgradeFn = useServerFn(upgradeToSilver);
  const accountFn = useServerFn(getAccount);
  const { pago } = Route.useSearch();
  const [busyTier, setBusyTier] = useState<PaidTier | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [silverSuccess, setSilverSuccess] = useState(false);
  const { data: account } = useQuery({
    queryKey: ["account", user?.id],
    queryFn: () => accountFn(),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (pago === "exito") void queryClient.invalidateQueries({ queryKey: ["account"] });
  }, [pago, queryClient]);

  const money = (value: number) => new Intl.NumberFormat(locale, { style: "currency", currency: PLAN_CURRENCY }).format(value);

  async function choosePlan(tier: PaidTier) {
    if (!user) {
      void navigate({ to: "/auth", search: { next: "/planes" } });
      return;
    }
    setBusyTier(tier);
    setErrorMessage("");
    setSilverSuccess(false);
    let attemptedUpgrade = false;
    try {
      const currentAccount = account ?? await accountFn();
      attemptedUpgrade = tier === "silver" && currentAccount.canUpgrade;
      if (attemptedUpgrade) {
        await upgradeFn();
        await queryClient.invalidateQueries({ queryKey: ["account"] });
        setSilverSuccess(true);
        return;
      }
      const result = await checkoutFn({ data: { tier, origin: window.location.origin } });
      window.location.assign(result.url);
    } catch {
      setErrorMessage(attemptedUpgrade
        ? "No se pudo completar la subida a Silver. No se cambió tu plan; inténtalo de nuevo."
        : "No se pudo iniciar el pago con Stripe. Inténtalo de nuevo en unos momentos.");
    } finally {
      setBusyTier(null);
    }
  }

  return (
    <AppShell>
      <section className="border-b pb-7">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary"><GraduationCap className="size-5" />ÉUF pro · CAD</p>
        <h1 className="mt-3 font-display text-4xl font-bold">{t("Planes")}</h1>
      </section>

      {pago === "exito" && <div role="status" className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-success/40 bg-success/10 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium"><CheckCircle2 className="size-5 shrink-0 text-success" />{t("¡Pago confirmado! Tu plan ya está activo o se activará en unos segundos.")}</p>
        <div className="flex flex-wrap gap-2"><Button asChild size="sm"><Link to="/redaction" search={{ sujet: undefined }}>{t("Empezar ahora")}</Link></Button><Button asChild size="sm" variant="outline"><Link to="/cuenta">{t("Mi cuenta")}</Link></Button></div>
      </div>}
      {pago === "cancelado" && <div role="status" className="mt-6 flex items-center gap-2 rounded-lg border bg-secondary/60 p-4 text-sm"><Info className="size-5 shrink-0 text-muted-foreground" /><p>{t("Pago cancelado. No se ha realizado ningún cobro.")}</p></div>}
      {silverSuccess && <div role="status" className="mt-6 rounded-lg border border-success/40 bg-success/10 p-4 text-sm font-medium">{t("Ya tienes Silver: tu cupo mensual aumentó a 60 consultas y conservas la misma fecha de renovación.")}</div>}
      {errorMessage && <p role="alert" className="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">{t(errorMessage)}</p>}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {PLAN_TIERS.map((plan) => {
          const features = plan.id === "gratuit"
            ? ["Una evaluación gratis por cuenta, solo en Redactar", "La revisión requiere un plan de pago"]
            : plan.id === "etudiant"
              ? ["30 consultas de IA al mes, entre evaluación y revisión", "Progreso en tu cuenta", "Cancela cuando quieras"]
              : plan.id === "silver"
                ? ["60 consultas de IA al mes, entre evaluación y revisión", "Sube desde Étudiant pagando solo la diferencia proporcional", "Cancela cuando quieras"]
                : plan.id === "sprint"
                  ? ["120 consultas de IA durante 60 días, entre evaluación y revisión", "Pago único, sin renovación automática", "Saldo independiente de tu suscripción mensual"]
                  : ["Licencia para grupos", "Precio y cupos a convenir"];
          const current = account?.monthlyTier === plan.id;
          const included = plan.id === "etudiant" && account?.monthlyTier === "silver";
          const upgrading = plan.id === "silver" && account?.canUpgrade;
          return (
            <article key={plan.id} className={`flex min-w-0 flex-col rounded-lg border bg-card p-6 shadow-soft ${plan.id === "silver" ? "border-primary ring-1 ring-primary" : "border-border"}`}>
              <h2 className="text-xl font-bold">{t(plan.labelKey)}</h2>
              <p className="mt-6 break-words font-display text-3xl font-bold">{plan.price === null ? t("A convenir") : money(plan.price)}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t(plan.period === "monthly" ? "por mes" : plan.period === "one_time" ? "Pago único · 60 días" : plan.period === "free" ? "Una sola prueba" : "Para instituciones")}</p>
              <ul className="my-7 flex-1 space-y-3 text-sm">{features.map((feature) => <li key={feature} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" /><span>{t(feature)}</span></li>)}</ul>
              {plan.id === "gratuit" ? <Button asChild variant="outline" className="h-auto min-h-10 w-full whitespace-normal px-3 py-2"><Link to="/redaction" search={{ sujet: undefined }}>{t("Empezar ahora")}</Link></Button>
                : plan.id === "institution" ? <Button asChild variant="outline" className="h-auto min-h-10 w-full whitespace-normal px-3 py-2"><a href={`mailto:${PRIVACY_CONTACT}?subject=Licence%20%C3%89UF%20pro`}><Mail />{t("Contactar")}</a></Button>
                  : <Button className="h-auto min-h-10 w-full whitespace-normal px-3 py-2" variant={plan.id === "silver" ? "default" : "outline"} disabled={busyTier !== null || current || included} onClick={() => void choosePlan(plan.id)}>
                    {upgrading ? <ArrowUp /> : <CreditCard />}
                    {busyTier === plan.id ? t(upgrading ? "Aplicando el cambio…" : "Redirigiendo a Stripe…") : current ? t("Plan actual") : included ? t("Incluido en Silver") : upgrading ? t("Subir a Silver") : user ? t("Elegir este plan") : t("Inicia sesión para elegir un plan")}
                  </Button>}
            </article>
          );
        })}
      </div>

      <div className="mt-7 rounded-lg border bg-secondary/40 p-5 text-sm">
        <h2 className="font-semibold">{t("Subida de Étudiant a Silver")}</h2>
        <p className="mt-2 text-muted-foreground">{t("Stripe cobra solo la diferencia proporcional por los días restantes. Tu cupo total del período pasa de 30 a 60, conservas tu fecha de corte y el próximo mes renuevas con Silver.")}</p>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">{t("Las consultas mensuales no se acumulan. Los intentos fallidos no descuentan consultas. Sprint conserva su propio saldo y vencimiento.")}</p>
      <p className="mt-3 text-sm text-muted-foreground">{t("Pagos seguros con Stripe en dólares canadienses (CAD). Puedes cancelar Étudiant o Silver en cualquier momento desde Mi cuenta.")}</p>
    </AppShell>
  );
}
