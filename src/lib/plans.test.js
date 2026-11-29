import { describe, expect, test } from "bun:test";
import { FREE_EVALUATIONS, PLAN_TIERS, PLAN_CURRENCY, PAYMENTS_ENABLED, freeEvaluationsRemaining, activeEntitlement, recordKey, planById } from "./plans";

describe("planes comerciales", () => {
  test("la prueba gratuita es una sola evaluación de Redactar por cuenta", () => {
    expect(FREE_EVALUATIONS).toBe(1);
    expect(freeEvaluationsRemaining(0)).toBe(1);
    expect(freeEvaluationsRemaining(1)).toBe(0);
    expect(freeEvaluationsRemaining(2, 5)).toBe(0);
  });
  test("Étudiant cuesta 15 CAD al mes e incluye 30 consultas", () => {
    expect(PLAN_CURRENCY).toBe("CAD");
    expect(planById("etudiant")).toMatchObject({ price: 15, period: "monthly", corrections: 30, cancellable: true });
  });
  test("Silver cuesta 30 CAD al mes e incluye 60 consultas", () => {
    expect(planById("silver")).toMatchObject({ price: 30, period: "monthly", corrections: 60, cancellable: true });
  });
  test("Sprint cuesta 50 CAD una vez e incluye 120 consultas durante 60 días", () => {
    expect(planById("sprint")).toMatchObject({ price: 50, period: "one_time", corrections: 120, days: 60, cancellable: false });
  });
  test("Cégep queda a convenir y los precios están en el orden comercial acordado", () => {
    expect(PLAN_TIERS.map((plan) => plan.price)).toEqual([0, 15, 30, 50, null]);
    expect(planById("institution")).toMatchObject({ price: null, period: "custom" });
  });
});

test("una suscripción cancelada conserva acceso solo hasta el vencimiento", () => {
  expect(activeEntitlement("cancelled", "2027-01-01", Date.parse("2026-11-11"))).toBe(true);
  expect(activeEntitlement("cancelled", "2026-11-01", Date.parse("2026-11-11"))).toBe(false);
});
test("los pagos están habilitados para Stripe", () => expect(PAYMENTS_ENABLED).toBe(true));
test("cada cuenta tiene claves de progreso independientes", () => expect(recordKey("tentatives", "a")).not.toBe(recordKey("tentatives", "b")));
