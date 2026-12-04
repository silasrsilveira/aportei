import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: NextRequest) {
  try {
    // Obter o token de autenticação do header
    const authHeader = req.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Não autorizado" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Verificar autenticação com Supabase
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      }
    );

    const { data: userData, error: authError } = await supabase.auth.getUser();

    if (authError || !userData.user) {
      return NextResponse.json(
        { error: "Não autorizado" },
        { status: 401 }
      );
    }

    const userId = userData.user.id;

    // Buscar stripe_customer_id do profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", userId)
      .single();

    if (profileError) {
      console.error("Portal: profile fetch error:", {
        code: profileError.code,
        message: profileError.message,
      });
      return NextResponse.json(
        { error: "Não foi possível buscar dados do perfil" },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil não encontrado" },
        { status: 404 }
      );
    }

    const stripeCustomerId = profile.stripe_customer_id;

    if (!stripeCustomerId) {
      console.log("Portal: no stripe_customer_id for user", { userId });
      return NextResponse.json(
        { error: "Usuário não possui assinatura Stripe ativa" },
        { status: 400 }
      );
    }

    console.log("Portal session requested:", {
      userId,
      hasCustomerId: Boolean(stripeCustomerId),
    });

    // Criar Stripe Billing Portal Session
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/planos`,
    });

    if (!portalSession.url) {
      return NextResponse.json(
        { error: "Não foi possível criar sessão do portal" },
        { status: 500 }
      );
    }

    console.log("✓ Portal session created:", { userId });

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    console.error("Stripe portal error:", {
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Não foi possível criar sessão do portal" },
      { status: 500 }
    );
  }
}
