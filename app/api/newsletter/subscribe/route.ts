import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/service";
import { welcomeEmailTemplate } from "@/lib/email/templates";

export async function POST(req: NextRequest) {
  try {
    const { email, name } = await req.json();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const supabase = await createClient();

    const existing = await (supabase as any)
      .from("newsletter_subscribers")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing.data) {
      return NextResponse.json({ error: "Already subscribed" }, { status: 400 });
    }

    const { data, error } = await (supabase as any)
      .from("newsletter_subscribers")
      .insert({
        email,
        name: name || null,
        subscribed: true,
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to subscribe:", error);
      return NextResponse.json({ error: "Failed to subscribe" }, { status: 500 });
    }

    if (name) {
      await sendEmail({
        to: email,
        subject: "Welcome to Our Newsletter!",
        html: welcomeEmailTemplate({ customerName: name, email }),
      });
    }

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error: any) {
    console.error("Newsletter subscribe error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
