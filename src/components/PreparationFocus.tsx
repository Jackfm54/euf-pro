import { useState } from "react";
import { ArrowRight, BookOpenText, CheckCheck, ChevronRight, PenLine } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/LanguageProvider";
import { CRITERES, REGLES, SUJETS } from "@/data/euf";

/** A real subject and criterion explorer, not an invented evaluation result. */
export function PreparationFocus() {
  const { t } = useLanguage();
  const [active, setActive] = useState(0);
  const [subjectIndex, setSubjectIndex] = useState(0);
  const criterion = CRITERES[active];
  const subject = SUJETS[subjectIndex];
  if (!criterion || !subject) return null;
  return (
    <div className="preparation-focus min-w-0">
      <div className="mission-visual" aria-label={`${REGLES.mots} ${t("palabras")}`}>
        <div className="mission-orbit" aria-hidden="true" />
        <div className="mission-core">
          <BookOpenText className="mb-3 size-6 text-accent" />
          <span className="font-display text-6xl font-extrabold leading-none">{REGLES.mots}</span>
          <span className="mt-2 text-sm text-hero-muted">{t("palabras")}</span>
          <span className="mt-4 border-t border-hero-line pt-3 text-xs text-hero-muted">Dissertation critique</span>
        </div>
        <span className="mission-marker"><PenLine className="size-6" /></span>
        <span className="mission-label">ÉUF / 0{active + 1}</span>
      </div>
      <div className="mb-4 hidden items-center justify-between sm:flex gap-3 text-sm text-hero-muted">
        <span className="flex items-center gap-2"><BookOpenText className="size-4 text-accent" />{t("Sujet sugerido")}</span>
        <Button variant="ghost" size="icon" className="size-8 text-hero-foreground hover:bg-hero-line hover:text-hero-foreground" title={t("Sujet sugerido")} aria-label={t("Sujet sugerido")} onClick={() => setSubjectIndex((value) => (value + 1) % SUJETS.length)}><ChevronRight /></Button>
      </div>
      <div className="manuscript">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3 text-xs text-muted-foreground"><span>ÉUF pro / {t("Sujets")}</span><PenLine className="size-4 text-primary" /></div>
        <p key={subject.id} dir="ltr" lang="fr" className="focus-content mt-3 line-clamp-2 font-display text-sm font-semibold leading-relaxed text-hero-foreground">{subject.enonce}</p>
        <Button asChild variant="link" className="mt-1 h-auto whitespace-normal px-0 py-2 text-start text-accent"><Link to="/sujets">{t("Ver los sujets")}<ArrowRight /></Link></Button>
      </div>
      <div className="mt-4 flex items-center gap-2" role="group" aria-label={t("Textes du cahier")}>
        {CRITERES.map((item, index) => <Button key={item.id} variant="ghost" className={`focus-tab flex-1 gap-2 ${active === index ? "bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground" : "bg-hero-line text-hero-foreground hover:bg-hero-line hover:text-hero-foreground"}`} aria-pressed={active === index} aria-label={t(item.titre)} title={t(item.titre)} onClick={() => setActive(index)}><CheckCheck className="size-4" />{t(item.numero)}</Button>)}
      </div>
      <div className="focus-detail mt-4" aria-live="polite" aria-atomic="true">
        <p key={criterion.id} className="focus-content font-display text-base font-bold text-hero-foreground">{t(criterion.titre)}</p>
        <p className="mt-2 text-sm leading-relaxed text-hero-muted">{t(criterion.resume)}</p>
      </div>
    </div>
  );
}
