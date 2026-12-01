import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email required" }, { status: 400 });
    }

    const supabase = await createClient();

    const { error } = await (supabase as any)
      .from("newsletter_subscribers")
      .update({ subscribed: false, unsubscribed_at: new Date().toISOString() })
      .eq("email", email);

    if (error) {
      console.error("Failed to unsubscribe:", error);
      return NextResponse.json({ error: "Failed to unsubscribe" }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: any) {
    console.error("Newsletter unsubscribe error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get("email");
    if (!email) {
      return NextResponse.json({ error: "Email required" }, { status: 400 });
    }

    const supabase = await createClient();

    const { error } = await (supabase as any)
      .from("newsletter_subscribers")
      .update({ subscribed: false, unsubscribed_at: new Date().toISOString() })
      .eq("email", email);

    if (error) {
      console.error("Failed to unsubscribe:", error);
    }

    return new NextResponse(`<!DOCTYPE html><html><head><title>Unsubscribed</title><style>body{font-family:Arial,sans-serif;text-align:center;padding:50px;background-color:#f4f4f4}.container{max-width:500px;margin:0 auto;background:white;padding:40px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1)}h1{color:#4F46E5}p{color:#666;line-height:1.6}</style></head><body><div class="container"><h1>✓ Unsubscribed</h1><p>You have been successfully unsubscribed from our newsletter.</p><p>We're sorry to see you go! If you change your mind, you can always resubscribe from our website.</p></div></body></html>`,
      { headers: { "Content-Type": "text/html" } }
    );
  } catch (error: any) {
    console.error("Newsletter unsubscribe error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
