import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const createStripeCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ tier: z.enum(["etudiant", "silver", "sprint"]), origin: z.string().url().max(300).optional() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { createCheckoutSession, isStripeConfigured, resolveAppOrigin } = await import("./stripe.server");
    if (!isStripeConfigured()) throw new Error("Stripe is not configured");
    const origin = resolveAppOrigin(data.origin);
    const [authUser, ent] = await Promise.all([
      supabaseAdmin.auth.admin.getUserById(context.userId),
      supabaseAdmin.from("professor_entitlements").select("stripe_customer_id,tier,status,valid_until,stripe_subscription_id").eq("user_id", context.userId).maybeSingle(),
    ]);
    const hasMonthlySubscription = ent.data?.status === "active" &&
      (ent.data.tier === "etudiant" || ent.data.tier === "silver") &&
      Date.parse(ent.data.valid_until) > Date.now() && Boolean(ent.data.stripe_subscription_id);
    if (hasMonthlySubscription && data.tier !== "sprint") throw new Error("An active monthly subscription already exists");
    const session = await createCheckoutSession({
      userId: context.userId,
      email: authUser.data?.user?.email ?? "",
      tier: data.tier,
      origin,
      customerId: ent.data?.stripe_customer_id ?? null,
    });
    return { url: session.url };
  });

export const upgradeToSilver = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ent, error } = await supabaseAdmin
      .from("professor_entitlements")
      .select("tier,status,valid_until,stripe_subscription_id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error("Account unavailable");
    if (
      ent?.tier !== "etudiant" ||
      ent.status !== "active" ||
      !ent.stripe_subscription_id ||
      Date.parse(ent.valid_until) <= Date.now()
    ) {
      throw new Error("Silver upgrade unavailable");
    }
    const { upgradeStripeSubscriptionToSilver } = await import("./stripe.server");
    await upgradeStripeSubscriptionToSilver(ent.stripe_subscription_id);
    const { error: updateError } = await supabaseAdmin
      .from("professor_entitlements")
      .update({ tier: "silver", updated_at: new Date().toISOString() })
      .eq("user_id", context.userId)
      .eq("stripe_subscription_id", ent.stripe_subscription_id)
      .eq("tier", "etudiant");
    if (updateError) throw new Error("Silver activation will finish after payment confirmation");
    return { ok: true, tier: "silver" as const };
  });
