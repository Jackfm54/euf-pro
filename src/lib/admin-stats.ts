import { PLAN_TIERS, activeEntitlement } from "./plans";

export type Entitlement = { user_id: string; plan: string; status: string; valid_until: string; tier: string | null };

/** Plan visible para el administrador: gratis salvo acceso pagado activo y vigente. */
export function planFor(ent: Entitlement | undefined, now = Date.now()) {
  if (!ent || !activeEntitlement(ent.status, ent.valid_until, now)) {
    return { tier: "gratis", period: null, price: 0 as number | null, activeValue: 0, monthlyValue: 0, validUntil: ent?.valid_until ?? null };
  }
  const tier = PLAN_TIERS.find((plan) => plan.id === ent.tier);
  if (!tier || tier.id === "gratuit") return { tier: "legacy", period: ent.plan, price: null, activeValue: 0, monthlyValue: 0, validUntil: ent.valid_until };
  const activeValue = tier.price ?? 0;
  const monthlyValue = tier.period === "monthly" && ent.status === "active"
    ? tier.price
    : tier.id === "sprint"
      ? Math.round((tier.price / 2) * 100) / 100
      : 0;
  return { tier: tier.id, period: tier.period, price: tier.price, activeValue, monthlyValue, validUntil: ent.valid_until };
}

/** Combina la suscripción mensual con todos los Sprint vigentes sin reemplazar ninguno. */
export function planWithSprints(ent: Entitlement | undefined, sprints: Entitlement[], now = Date.now()) {
  const monthly = planFor(ent, now);
  const activeSprints = sprints.filter((pass) => activeEntitlement(pass.status, pass.valid_until, now));
  if (activeSprints.length === 0) return monthly;
  const sprintActiveValue = activeSprints.length * 50;
  const sprintMonthlyValue = activeSprints.length * 25;
  if (monthly.tier === "gratis") {
    return { ...planFor(activeSprints[0], now), activeValue: sprintActiveValue, monthlyValue: sprintMonthlyValue };
  }
  return { ...monthly, activeValue: monthly.activeValue + sprintActiveValue, monthlyValue: monthly.monthlyValue + sprintMonthlyValue };
}

/** Serie diaria de los últimos `days` días (UTC) para la gráfica de uso. */
export function dailySeries(
  rows: { evals: { created_at: string; status: string }[]; reviews: { created_at: string; status: string }[]; signups: { created_at: string }[] },
  days = 30,
  now = Date.now(),
) {
  const start = new Date(now); start.setUTCHours(0, 0, 0, 0); start.setUTCDate(start.getUTCDate() - (days - 1));
  const out = Array.from({ length: days }, (_, i) => {
    const d = new Date(start); d.setUTCDate(d.getUTCDate() + i);
    return { date: d.toISOString().slice(0, 10), evaluaciones: 0, fallas: 0, revisiones: 0, registros: 0 };
  });
  const idx = new Map(out.map((o, i) => [o.date, i]));
  const at = (iso: string) => idx.get(iso.slice(0, 10));
  for (const e of rows.evals) { const i = at(e.created_at); if (i === undefined) continue; if (e.status === "completed") out[i].evaluaciones++; else if (e.status === "failed") out[i].fallas++; }
  for (const r of rows.reviews) { const i = at(r.created_at); if (i !== undefined && r.status === "completed") out[i].revisiones++; }
  for (const s of rows.signups) { const i = at(s.created_at); if (i !== undefined) out[i].registros++; }
  return out;
}
