import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

type SubscriptionStatus = "active" | "trialing" | "past_due" | "canceled";

function mapStripeStatusToApp(stripeStatus: string): SubscriptionStatus {
  switch (stripeStatus) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
    case "unpaid":
      return "past_due";
    case "canceled":
      return "canceled";
    default:
      return "active";
  }
}

async function handleCheckoutSessionCompleted(
  event: Stripe.Event
): Promise<{ success: boolean; statusCode: number }> {
  const session = event.data.object as Stripe.Checkout.Session;

  if (session.mode !== "subscription") {
    console.log("Checkout session não é subscription, ignorando");
    return { success: true, statusCode: 200 };
  }

  const userId =
    session.metadata?.user_id ??
    session.client_reference_id;

  if (!userId) {
    console.error("checkout.session.completed: userId não encontrado");
    return { success: false, statusCode: 500 };
  }

  const customerId = session.customer as string;
  const subscriptionId = session.subscription as string;

  if (!customerId || !subscriptionId) {
    console.error("checkout.session.completed: customer ou subscription ausentes");
    return { success: false, statusCode: 500 };
  }

  // Log de diagnóstico (SEM SECRETS)
  console.log("Checkout webhook:", {
    eventType: event.type,
    userId,
    hasCustomer: Boolean(customerId),
    hasSubscription: Boolean(subscriptionId),
  });

  // Criar cliente Supabase com service role key
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plano: "plus",
      plano_status: "active",
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
    })
    .eq("id", userId)
    .select("id, plano, plano_status")
    .single();

  if (error) {
    console.error("Supabase profile update error:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    return { success: false, statusCode: 500 };
  }

  if (!data) {
    console.error("checkout.session.completed: nenhuma linha retornada", {
      userId,
    });
    return { success: false, statusCode: 500 };
  }

  // Validar que os dados foram realmente atualizados
  if (data.plano !== "plus" || data.plano_status !== "active") {
    console.error("checkout.session.completed: dados inconsistentes", {
      userId,
      plano: data.plano,
      plano_status: data.plano_status,
    });
    return { success: false, statusCode: 500 };
  }

  console.log("✓ Checkout completed successfully", { userId });
  return { success: true, statusCode: 200 };
}

async function handleSubscriptionUpdated(
  event: Stripe.Event
): Promise<{ success: boolean; statusCode: number }> {
  const subscription = event.data.object as Stripe.Subscription;
  const subscriptionId = subscription.id;
  const newStatus = mapStripeStatusToApp(subscription.status);

  console.log("Subscription updated webhook:", {
    subscriptionId,
    newStatus,
  });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plano_status: newStatus,
    })
    .eq("stripe_subscription_id", subscriptionId)
    .select("id");

  if (error) {
    console.error("Supabase subscription update error:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    return { success: false, statusCode: 500 };
  }

  if (!data || data.length === 0) {
    console.warn("No profile found for subscription", { subscriptionId });
    return { success: true, statusCode: 200 };
  }

  console.log("✓ Subscription updated", { subscriptionId, newStatus });
  return { success: true, statusCode: 200 };
}

async function handleSubscriptionDeleted(
  event: Stripe.Event
): Promise<{ success: boolean; statusCode: number }> {
  const subscription = event.data.object as Stripe.Subscription;
  const subscriptionId = subscription.id;
  const cancelAtPeriodEnd = subscription.cancel_at_period_end;

  console.log("Subscription deleted webhook:", {
    subscriptionId,
    cancelAtPeriodEnd,
  });

  // Se cancel_at_period_end=true, o usuário mantém acesso até fim do período
  // Apenas definir como canceled se a assinatura foi realmente encerrada
  if (cancelAtPeriodEnd) {
    console.log("Subscription marked for cancellation at period end, keeping active", {
      subscriptionId,
    });
    return { success: true, statusCode: 200 };
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plano: "free",
      plano_status: "canceled",
    })
    .eq("stripe_subscription_id", subscriptionId)
    .select("id");

  if (error) {
    console.error("Supabase subscription delete error:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    return { success: false, statusCode: 500 };
  }

  if (!data || data.length === 0) {
    console.warn("No profile found for subscription downgrade", { subscriptionId });
    return { success: true, statusCode: 200 };
  }

  console.log("✓ Subscription downgraded to free", { subscriptionId });
  return { success: true, statusCode: 200 };
}

async function handleInvoicePaymentFailed(
  event: Stripe.Event
): Promise<{ success: boolean; statusCode: number }> {
  const invoice = event.data.object as unknown as { subscription?: string };
  const subscriptionId = invoice.subscription;

  if (!subscriptionId) {
    console.log("Invoice payment failed: no subscription");
    return { success: true, statusCode: 200 };
  }

  console.log("Invoice payment failed webhook:", { subscriptionId });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plano_status: "past_due",
    })
    .eq("stripe_subscription_id", subscriptionId)
    .select("id");

  if (error) {
    console.error("Supabase payment failed update error:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    return { success: false, statusCode: 500 };
  }

  if (!data || data.length === 0) {
    console.warn("No profile found for subscription", { subscriptionId });
    return { success: true, statusCode: 200 };
  }

  console.log("✓ Subscription marked as past_due", { subscriptionId });
  return { success: true, statusCode: 200 };
}

export async function POST(req: NextRequest) {
  try {
    // Ler o body bruto para validação de assinatura
    const rawBody = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      console.error("Webhook sem assinatura Stripe");
      return NextResponse.json(
        { error: "Assinatura ausente" },
        { status: 400 }
      );
    }

    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      console.error("STRIPE_WEBHOOK_SECRET não configurado");
      return NextResponse.json(
        { error: "Configuração do servidor incompleta" },
        { status: 500 }
      );
    }

    // Validar assinatura do webhook
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      console.error("Falha ao validar assinatura Stripe:", message);
      return NextResponse.json(
        { error: "Assinatura inválida" },
        { status: 400 }
      );
    }

    console.log(`[Webhook] Event type: ${event.type}`);

    // Processar eventos reconhecidos
    let result: { success: boolean; statusCode: number } = {
      success: true,
      statusCode: 200,
    };

    switch (event.type) {
      case "checkout.session.completed": {
        result = await handleCheckoutSessionCompleted(event);
        break;
      }

      case "customer.subscription.updated": {
        result = await handleSubscriptionUpdated(event);
        break;
      }

      case "customer.subscription.deleted": {
        result = await handleSubscriptionDeleted(event);
        break;
      }

      case "invoice.payment_failed": {
        result = await handleInvoicePaymentFailed(event);
        break;
      }

      default:
        console.log(`Unrecognized event type: ${event.type}`);
        break;
    }

    if (!result.success) {
      return NextResponse.json(
        { error: "Failed to process event" },
        { status: result.statusCode }
      );
    }

    return NextResponse.json({ received: true }, { status: result.statusCode });
  } catch (error) {
    console.error("Stripe webhook error:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Failed to process webhook" },
      { status: 500 }
    );
  }
}
