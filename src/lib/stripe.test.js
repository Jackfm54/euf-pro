import { describe, expect, test } from "bun:test";
import {
  entitlementFromCheckout,
  entitlementFromSubscription,
  isStripeConfigured,
  monthlyTierFromPriceId,
  resolveAppOrigin,
  sprintPassFromCheckout,
  upgradeStripeSubscriptionToSilver,
  verifyStripeSignature,
} from "./stripe.server";

async function sign(secret, timestamp, body) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${timestamp}.${body}`));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `t=${timestamp},v1=${hex}`;
}

describe("firma de webhooks Stripe", () => {
  test("acepta una firma válida y rechaza contenido alterado o antiguo", async () => {
    const secret = "whsec_test_123456";
    const body = '{"id":"evt_1"}';
    const now = 1_700_000_000;
    const header = await sign(secret, now - 10, body);
    expect(await verifyStripeSignature(body, header, secret, now)).toBe(true);
    expect(await verifyStripeSignature('{"id":"evt_2"}', header, secret, now)).toBe(false);
    expect(await verifyStripeSignature(body, await sign(secret, now - 400, body), secret, now)).toBe(false);
  });
});

describe("activación de planes", () => {
  const now = Date.parse("2026-11-22T00:00:00Z");
  test("Étudiant y Silver se activan como suscripciones mensuales", () => {
    for (const tier of ["etudiant", "silver"]) {
      const ent = entitlementFromCheckout({ id: `cs_${tier}`, mode: "subscription", payment_status: "paid", customer: "cus_123", subscription: "sub_456", metadata: { user_id: "user-1", tier } }, now);
      expect(ent).toMatchObject({ tier, plan: "monthly", status: "active", stripe_customer_id: "cus_123", stripe_subscription_id: "sub_456" });
    }
  });
  test("Sprint crea un pase independiente de 120 consultas y exactamente 60 días", () => {
    const pass = sprintPassFromCheckout({ id: "cs_sprint", mode: "payment", payment_status: "paid", customer: "cus_789", metadata: { user_id: "user-2", tier: "sprint" } }, now);
    expect(pass).toMatchObject({ user_id: "user-2", quota: 120, stripe_checkout_session_id: "cs_sprint" });
    expect(Date.parse(pass.valid_until) - now).toBe(60 * 86_400_000);
    expect(entitlementFromCheckout({ id: "cs_sprint", mode: "payment", payment_status: "paid", metadata: { user_id: "user-2", tier: "sprint" } }, now)).toBeNull();
  });
  test("un Sprint sin pagar no activa ningún pase", () => {
    expect(sprintPassFromCheckout({ id: "cs_unpaid", payment_status: "unpaid", metadata: { user_id: "user-2", tier: "sprint" } })).toBeNull();
  });
  test("cancelar al final del período conserva la fecha de acceso", () => {
    const endSec = Math.floor(Date.parse("2026-12-22T00:00:00Z") / 1000);
    expect(entitlementFromSubscription({ id: "sub_456", status: "active", cancel_at_period_end: true, current_period_end: endSec }, now)).toMatchObject({ status: "cancelled", valid_until: "2026-12-22T00:00:00.000Z" });
  });
});

describe("configuración y subida a Silver", () => {
  test("requiere clave secreta y los tres identificadores de precio", () => {
    expect(isStripeConfigured({})).toBe(false);
    expect(isStripeConfigured({ STRIPE_SECRET_KEY: "sk_test_1", STRIPE_PRICE_ETUDIANT: "price_1", STRIPE_PRICE_SILVER: "price_2", STRIPE_PRICE_SPRINT: "price_3" })).toBe(true);
  });
  test("reconoce los precios mensuales sin aceptar el precio Sprint", () => {
    const env = { STRIPE_PRICE_ETUDIANT: "price_e", STRIPE_PRICE_SILVER: "price_s", STRIPE_PRICE_SPRINT: "price_p" };
    expect(monthlyTierFromPriceId("price_e", env)).toBe("etudiant");
    expect(monthlyTierFromPriceId("price_s", env)).toBe("silver");
    expect(monthlyTierFromPriceId("price_p", env)).toBeNull();
  });
  test("la subida cobra el prorrateo y conserva la fecha de corte", async () => {
    const originalFetch = globalThis.fetch;
    const oldSilver = process.env.STRIPE_PRICE_SILVER;
    const oldKey = process.env.STRIPE_SECRET_KEY;
    const bodies = [];
    process.env.STRIPE_PRICE_SILVER = "price_silver";
    process.env.STRIPE_SECRET_KEY = "sk_test_example";
    globalThis.fetch = async (input, init) => {
      if (init?.method === "GET") return new Response(JSON.stringify({ id: "sub_1", items: { data: [{ id: "si_1" }] } }), { status: 200 });
      bodies.push(new URLSearchParams(String(init?.body)));
      return new Response("{}", { status: 200 });
    };
    try {
      await upgradeStripeSubscriptionToSilver("sub_1");
      expect(bodies[0].get("items[0][id]")).toBe("si_1");
      expect(bodies[0].get("items[0][price]")).toBe("price_silver");
      expect(bodies[0].get("proration_behavior")).toBe("always_invoice");
      expect(bodies[0].get("payment_behavior")).toBe("error_if_incomplete");
      expect(bodies[0].has("billing_cycle_anchor")).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
      if (oldSilver === undefined) delete process.env.STRIPE_PRICE_SILVER; else process.env.STRIPE_PRICE_SILVER = oldSilver;
      if (oldKey === undefined) delete process.env.STRIPE_SECRET_KEY; else process.env.STRIPE_SECRET_KEY = oldKey;
    }
  });
  test("solo acepta HTTPS o localhost", () => {
    expect(resolveAppOrigin("https://euf-pro.vercel.app/planes", {})).toBe("https://euf-pro.vercel.app");
    expect(resolveAppOrigin("http://localhost:8080/planes", {})).toBe("http://localhost:8080");
    expect(() => resolveAppOrigin("javascript:alert(1)", {})).toThrow();
  });
});
