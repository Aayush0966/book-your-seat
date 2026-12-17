import { NextResponse } from "next/server";
import { z } from "zod";
import { sendContactMessage } from "@/lib/nodeMailer";

const schema = z.object({
    name: z.string().trim().min(1, "Please enter your name").max(100),
    email: z.string().trim().email("Please enter a valid email address"),
    message: z.string().trim().min(10, "Please write at least 10 characters").max(4000),
});

export async function POST(request: Request) {
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid message" }, { status: 400 });
    }
    try {
        await sendContactMessage(parsed.data);
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Contact form delivery failed:", error);
        return NextResponse.json({ error: "We couldn't send your message right now. Please email us instead." }, { status: 502 });
    }
}
