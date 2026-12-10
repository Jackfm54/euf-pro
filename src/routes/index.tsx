import { PreparationFocus } from "@/components/PreparationFocus";
import { ArrowUpRight } from "lucide-react";
import { translate } from "@/lib/translations";
import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpenText, CalendarDays, Clock, PenLine, Target, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CRITERES, DATES_EPREUVE, REGLES, SUJETS } from "@/data/euf";
import { resultat, useTentatives } from "@/lib/euf-progress";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Préparation à l'Épreuve uniforme de français | Montréal | ÉUF pro" },
      {
        name: "description",
        content:
          "Practica la dissertation critique de 900 palabras en 4 h 30 y evalúa tu progreso según los tres criterios oficiales de la épreuve uniforme de français.",
      },
      { property: "og:title", content: "Préparation à l'Épreuve uniforme de français | ÉUF pro" },
      {
        property: "og:description",
        content:
          "Entrenamiento cronometrado, autoevaluación con la grille officielle y seguimiento de progreso para la ÉUF.",
      },
    ],
  }),
  component: Index,
});

function prochaineDate() {
  const today = new Date().toISOString().slice(0, 10);
  return DATES_EPREUVE.find((d) => d >= today) ?? DATES_EPREUVE[DATES_EPREUVE.length - 1];
}

function Index() {
  const { t, locale, language } = useLanguage();
  const { tentatives } = useTentatives();
  const derniers = tentatives.slice(0, 3).map((t) => ({ t, r: resultat(t) }));
  const moyenne = (id: "argumentation" | "structure" | "langue") =>
    tentatives.length
      ? Math.round(
          tentatives.reduce((a, t) => a + resultat(t)[id], 0) / tentatives.length,
        )
      : 0;

  const date = prochaineDate();
  const jours = Math.max(
    0,
    Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000),
  );

  return (
    <AppShell>
      <section className="study-hero">
        <div className="hero-layout">
          <div className="min-w-0">
            <p className="hero-eyebrow mb-4 flex items-center gap-2 text-xs font-medium uppercase"><span className="h-1.5 w-5 bg-accent" />Épreuve uniforme de français · DEC</p>
            <h1 className="hero-brand font-extrabold">ÉUF <span>pro.</span></h1>
            <h2 className="mt-5 max-w-xl text-2xl font-bold leading-tight sm:text-3xl">{t("Prepara tu dissertation critique con las reglas oficiales")}</h2>
            <p className="mt-4 hidden max-w-xl text-sm leading-relaxed text-hero-muted sm:block">{t("900 palabras, 4 h 30, tres criterios que debes aprobar con cote C (60 %). Escribe con cronómetro, autoevalúate con la grille de correction y sigue tu progreso ensayo tras ensayo.")}</p>
            <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
              <Button asChild size="lg" variant="premium" className="h-auto min-h-11 whitespace-normal px-5"><Link to="/redaction" search={{ sujet: undefined }}><PenLine />{t("Empezar una redacción")}<ArrowUpRight /></Link></Button>
              <Button asChild size="lg" variant="outline" className="h-auto min-h-11 whitespace-normal rounded-md border-hero-line bg-transparent px-5 text-hero-foreground hover:bg-hero-line hover:text-hero-foreground"><Link to="/sujets">{t("Ver los sujets")}</Link></Button>
            </div>
          </div>
          <PreparationFocus />
        </div>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-t border-hero-line pt-5 text-xs text-hero-muted sm:text-sm">
          <span className="hero-stat flex items-center gap-2"><Clock className="size-4 text-accent" />{REGLES.duree} {t("de examen")}</span>
          <span className="hero-stat flex items-center gap-2"><Target className="size-4 text-accent" />{t("máx.")} {REGLES.erreursMax} {t("errores de lengua")}</span>
          <span className="hero-stat hidden items-center gap-2 sm:flex"><CalendarDays className="size-4 text-accent" />{t("próxima épreuve en {count} días", { count: jours })} · {new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })}</span>
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {CRITERES.map((c) => {
          const m = moyenne(c.id);
          return (
            <Card key={c.id} className="criterion-card shadow-soft">
              <CardHeader>
                <div className="flex items-center justify-between gap-3"><CardDescription>{t(c.numero)}</CardDescription><span className="criterion-symbol">{c.id === "argumentation" ? <Target className="size-5" /> : c.id === "structure" ? <BookOpenText className="size-5" /> : <PenLine className="size-5" />}</span></div>
                <CardTitle className="text-lg">{t(c.titre)}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{t(c.resume)}</p>
                <Progress value={m} />
                <p className="text-sm font-medium">
                  {t("Promedio:")} {tentatives.length ? `${m} %` : t("sin datos")}{" "}
                  {tentatives.length ? (
                    <span className={m >= 60 ? "text-success" : "text-destructive"}>
                      {t(m >= 60 ? "· aprobado" : "· bajo el umbral")}
                    </span>
                  ) : null}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />{t("Últimos ensayos")}</CardTitle>
            <CardDescription>{t("Tus tres redacciones más recientes.")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {derniers.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("Todavía no hay ensayos. Empieza con un sujet y tu primera dissertation.")}</p>
            ) : (
              derniers.map(({ t, r }) => (
                <div
                  key={t.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl border border-border p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{t.sujetEnonce}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(t.date).toLocaleDateString(locale)} · {t.mots} {translate(language, "palabras")} ·{" "}
                      {t.erreurs} {translate(language, "errores")}
                    </p>
                  </div>
                  <Badge variant={r.reussi ? "default" : "destructive"} className="shrink-0">
                    {r.global} %
                  </Badge>
                </div>
              ))
            )}
            <Button asChild variant="ghost" className="w-full">
              <Link to="/progres">{t("Ver todo el progreso")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-lg">{t("Sujet sugerido")}</CardTitle>
            <CardDescription>{t("Elegido entre {count} sujets.", { count: SUJETS.length })}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p dir="ltr" lang="fr" className="text-sm font-medium">{SUJETS[0].enonce}</p>
            <p className="text-xs text-muted-foreground">{SUJETS[0].corpus}</p>
            <Button asChild className="w-full">
              <Link to="/redaction" search={{ sujet: SUJETS[0].id }}>{t("Redactar este sujet")}</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}
