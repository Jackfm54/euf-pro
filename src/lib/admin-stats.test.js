import { describe, expect, test } from "bun:test";
import { dailySeries, planFor, planWithSprints } from "./admin-stats.ts";

const now = Date.parse("2026-11-10T12:00:00Z");
const future = "2026-12-31T00:00:00Z";
const monthly = (tier, status = "active") => ({ user_id: "u", plan: "monthly", status, valid_until: future, tier });
const sprint = { user_id: "u", plan: "one_time", status: "active", valid_until: future, tier: "sprint" };

describe("plan e ingresos de cada usuario", () => {
  test("sin acceso pagado o vencido es Gratis a 0", () => {
    expect(planFor(undefined, now)).toMatchObject({ tier: "gratis", price: 0, activeValue: 0, monthlyValue: 0 });
    expect(planFor({ ...monthly("etudiant"), valid_until: "2026-11-01T00:00:00Z" }, now).tier).toBe("gratis");
  });
  test("Étudiant activo suma 15 CAD recurrentes; cancelado vigente no suma renovación", () => {
    expect(planFor(monthly("etudiant"), now)).toMatchObject({ price: 15, activeValue: 15, monthlyValue: 15 });
    expect(planFor(monthly("etudiant", "cancelled"), now)).toMatchObject({ price: 15, activeValue: 15, monthlyValue: 0 });
  });
  test("Silver activo suma 30 CAD recurrentes y cancelado conserva valor activo", () => {
    expect(planFor(monthly("silver"), now)).toMatchObject({ price: 30, activeValue: 30, monthlyValue: 30 });
    expect(planFor(monthly("silver", "cancelled"), now)).toMatchObject({ price: 30, activeValue: 30, monthlyValue: 0 });
  });
  test("Sprint de 50 CAD se prorratea a 25 CAD mensuales estimados", () => {
    expect(planFor(sprint, now)).toMatchObject({ price: 50, activeValue: 50, monthlyValue: 25 });
  });
  test("Silver y Sprint se suman sin reemplazar el plan mensual", () => {
    expect(planWithSprints(monthly("silver"), [sprint], now)).toMatchObject({ tier: "silver", price: 30, activeValue: 80, monthlyValue: 55 });
  });
  test("dos Sprint activos conservan sus valores independientes", () => {
    expect(planWithSprints(undefined, [sprint, { ...sprint }], now)).toMatchObject({ tier: "sprint", activeValue: 100, monthlyValue: 50 });
  });
  test("institution queda a convenir", () => {
    expect(planFor({ user_id: "u", plan: "custom", status: "active", valid_until: future, tier: "institution" }, now)).toMatchObject({ price: null, activeValue: 0, monthlyValue: 0 });
  });
});

test("la gráfica cuenta evaluaciones, fallas, revisiones y registros por día", () => {
  const series = dailySeries({
    evals: [{ created_at: "2026-11-10T08:00:00Z", status: "completed" }, { created_at: "2026-11-10T09:00:00Z", status: "failed" }, { created_at: "2026-01-01T00:00:00Z", status: "completed" }],
    reviews: [{ created_at: "2026-11-09T10:00:00Z", status: "completed" }],
    signups: [{ created_at: "2026-11-10T01:00:00Z" }],
  }, 30, now);
  expect(series).toHaveLength(30);
  expect(series[29]).toEqual({ date: "2026-11-10", evaluaciones: 1, fallas: 1, revisiones: 0, registros: 1 });
  expect(series[28].revisiones).toBe(1);
});
