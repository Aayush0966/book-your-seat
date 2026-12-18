import { sendCode, updateNewPassword, verifyCode } from "@/services/userService";
import { NextResponse } from "next/server";

interface ForgotPasswordData {
    email: string;
    code: number;
    password: string;
}

async function handleEmailStep(data: ForgotPasswordData) {
    const res = await sendCode(data.email);
    if (res.error) {
        return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ message: res.message }, { status: 200 });
}

async function handleCodeStep(data: ForgotPasswordData) {
    const res = await verifyCode(data.email, data.code);
    if (res.error) {
        return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ message: res.message }, { status: 200 });
}

async function handlePasswordStep(data: ForgotPasswordData) {
    const res = await updateNewPassword(data.email, data.password, data.code);
    if (res.error) {
        return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ message: res.message }, { status: 200 });
}

export async function POST(request: Request) {
    const { step, data } = (await request.json()) as { step: string; data: ForgotPasswordData };

    switch (step) {
        case 'email':
            return handleEmailStep(data);
        case 'code':
            return handleCodeStep(data);
        case 'password':
            return handlePasswordStep(data);
        default:
            return NextResponse.json({ error: 'Invalid step' }, { status: 400 });
    }
}