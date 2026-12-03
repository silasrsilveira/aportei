import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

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
  event: Stripe.Event,
  supabase: ReturnType<typeof getSupabaseServerClient>
) {
  const session = event.data.object as Stripe.Checkout.Session;

  if (session.mode !== "subscription") {
    console.log("Checkout session não é subscription, ignorando");
    return;
  }

  const userId =
    session.metadata?.user_id || session.client_reference_id;

  if (!userId) {
    console.error(
      "checkout.session.completed: user_id não encontrado em metadata ou client_reference_id"
    );
    return;
  }

  const customerId = session.customer as string;
  const subscriptionId = session.subscription as string;

  if (!customerId || !subscriptionId) {
    console.error(
      "checkout.session.completed: customer_id ou subscription_id ausentes"
    );
    return;
  }

  console.log(
    `Atualizando profile para user_id=${userId} com customer=${customerId}, subscription=${subscriptionId}`
  );

  const { error } = await supabase
    .from("profiles")
    .update({
      plano: "plus",
      plano_status: "active",
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
    })
    .eq("id", userId);

  if (error) {
    console.error("Erro ao atualizar profile após checkout:", error);
  } else {
    console.log(`✓ Profile atualizado com sucesso para user_id=${userId}`);
  }
}

async function handleSubscriptionUpdated(
  event: Stripe.Event,
  supabase: ReturnType<typeof getSupabaseServerClient>
) {
  const subscription = event.data.object as Stripe.Subscription;
  const subscriptionId = subscription.id;
  const newStatus = mapStripeStatusToApp(subscription.status);

  console.log(
    `Atualizando assinatura ${subscriptionId} para status=${newStatus}`
  );

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plano_status: newStatus,
    })
    .eq("stripe_subscription_id", subscriptionId)
    .select("id");

  if (error) {
    console.error("Erro ao atualizar status de assinatura:", error);
  } else if (data && data.length > 0) {
    console.log(
      `✓ Assinatura atualizada para ${data[0].id}: ${newStatus}`
    );
  } else {
    console.warn(
      `Nenhum profile encontrado com subscription_id=${subscriptionId}`
    );
  }
}

async function handleSubscriptionDeleted(
  event: Stripe.Event,
  supabase: ReturnType<typeof getSupabaseServerClient>
) {
  const subscription = event.data.object as Stripe.Subscription;
  const subscriptionId = subscription.id;

  console.log(`Downgrading para FREE: subscription_id=${subscriptionId}`);

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plano: "free",
      plano_status: "canceled",
    })
    .eq("stripe_subscription_id", subscriptionId)
    .select("id");

  if (error) {
    console.error("Erro ao fazer downgrade de assinatura:", error);
  } else if (data && data.length > 0) {
    console.log(
      `✓ Downgrade realizado para ${data[0].id}: free/canceled`
    );
  } else {
    console.warn(
      `Nenhum profile encontrado com subscription_id=${subscriptionId}`
    );
  }
}

async function handleInvoicePaymentFailed(
  event: Stripe.Event,
  supabase: ReturnType<typeof getSupabaseServerClient>
) {
  const invoice = event.data.object as unknown as { subscription?: string };
  const subscriptionId = invoice.subscription;

  if (!subscriptionId) {
    console.log("Invoice sem subscription, ignorando");
    return;
  }

  console.log(
    `Marcando assinatura ${subscriptionId} como past_due (pagamento falhou)`
  );

  const { data, error } = await supabase
    .from("profiles")
    .update({
      plano_status: "past_due",
    })
    .eq("stripe_subscription_id", subscriptionId)
    .select("id");

  if (error) {
    console.error("Erro ao atualizar status de pagamento falho:", error);
  } else if (data && data.length > 0) {
    console.log(
      `✓ Status atualizado para ${data[0].id}: past_due`
    );
  } else {
    console.warn(
      `Nenhum profile encontrado com subscription_id=${subscriptionId}`
    );
  }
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

    console.log(`[Webhook] Evento recebido: ${event.type}`);

    // Inicializar cliente Supabase para operações server-side
    let supabase: ReturnType<typeof getSupabaseServerClient> | null = null;

    // Processar eventos reconhecidos
    switch (event.type) {
      case "checkout.session.completed": {
        supabase = getSupabaseServerClient();
        await handleCheckoutSessionCompleted(event, supabase);
        break;
      }

      case "customer.subscription.updated": {
        supabase = getSupabaseServerClient();
        await handleSubscriptionUpdated(event, supabase);
        break;
      }

      case "customer.subscription.deleted": {
        supabase = getSupabaseServerClient();
        await handleSubscriptionDeleted(event, supabase);
        break;
      }

      case "invoice.payment_failed": {
        supabase = getSupabaseServerClient();
        await handleInvoicePaymentFailed(event, supabase);
        break;
      }

      default:
        console.log(`Evento não reconhecido: ${event.type} (ignorado)`);
        // Retornar sucesso mesmo para eventos não reconhecidos
        // (Stripe espera 2xx para não reenviar)
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Erro ao processar webhook Stripe:", error);
    return NextResponse.json(
      { error: "Erro ao processar webhook" },
      { status: 500 }
    );
  }
}
