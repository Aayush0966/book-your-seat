import { isDemoAccount } from '@/lib/demo';
import * as userQueries from "@/database/user/queries";
import { sendForgetPasswordCode, sendWelcomeEmail } from "@/lib/nodeMailer";
import { comparePasswords, saltAndHashPassword } from "@/lib/password";
import { SignupDetails } from "@/types/auth";
import { welcomeMailOptions } from "./mailTemplates/welcomeMail";
import { randomInt } from "node:crypto";
import { sendCodeMailOptions } from "./mailTemplates/forgetPassMail";


export const handleCreateAccount = async (signupDetails: SignupDetails) => {
    if (isDemoAccount(signupDetails.email)) return { success: false, error: 'This email is reserved for the demo.' };
    const existingUser = await userQueries.getUserByEmail(signupDetails.email);
    if (existingUser) {
        return { success: false, error: "User already exists" }
    }
    signupDetails.password = await saltAndHashPassword(signupDetails.password)

    const newUser = await userQueries.createAccount(signupDetails);
    if (!newUser) {
        return { success: false, error: "Something went wrong" }
    }
    if (process.env.EMAIL && process.env.EMAIL_PASSWORD) {
        await sendWelcomeEmail(welcomeMailOptions(newUser.email, newUser.fullName));
    }
    return { success: true, data: newUser }
}

export const handleLogin = async (email: string, password: string) => {
    const existingUser = await userQueries.getUserByEmailWithPassword(email);
    if (!existingUser?.password) {
        return null;
    }
    const isValid = await comparePasswords(password, existingUser.password);
    if (!isValid) {
        return null;
    }

    const { password: _, otp: __, otpExpiresAt: ___, ...user } = existingUser;
    return user;
}

export const fetchUserDetails = async (userId: number) => {
    const user = await userQueries.getUserByIdWithBookings(userId);
    return user ?? null;
}

export async function sendCode(email: string) {
    if (!process.env.EMAIL || !process.env.EMAIL_PASSWORD) throw new Error('Email delivery is not configured');
    if (isDemoAccount(email)) return;

    const user = await userQueries.getUserByEmailWithPassword(email);
    if (!user?.password) return;

    const now = Date.now();
    const code = randomInt(100_000, 1_000_000);
    const stored = await userQueries.setPasswordResetCode(email, code, now);
    if (stored) await sendForgetPasswordCode(sendCodeMailOptions(email, user.fullName, code));
}

export async function verifyCode(email: string, code: number) {
    const user = await userQueries.getUserByEmail(email);
    return !isDemoAccount(email) && user?.otp === code && Number(user.otpExpiresAt) > Date.now();
}

export async function updateNewPassword(email: string, password: string, otp: number) {
    if (!await verifyCode(email, otp)) return false;
    return userQueries.updatePassword(email, await saltAndHashPassword(password), otp);
}

// Google OAuth functions
export const handleGoogleSignIn = async (email: string, name: string, googleId: string) => {
    try {
        // Check if account already exists with this Google ID
        const existingAccount = await userQueries.getAccountByProvider("google", googleId);
        
        if (existingAccount) {
            // User already has Google account linked
            return {
                success: true,
                user: existingAccount.user
            };
        }

        // Check if user exists with this email
        const existingUser = await userQueries.getUserByEmail(email);
        
        if (existingUser) {
            // User exists, link Google account
            await userQueries.linkGoogleAccount(existingUser.id, "google", googleId);
            return {
                success: true,
                user: existingUser
            };
        } else {
            // Create new user and link Google account
            const newUser = await userQueries.createGoogleUser(email, name);
            if (!newUser) {
                return {
                    success: false,
                    error: "Failed to create user"
                };
            }
            
            await userQueries.linkGoogleAccount(newUser.id, "google", googleId);
            
            // Send welcome email
            await sendWelcomeEmail(welcomeMailOptions(newUser.email, newUser.fullName));
            
            return {
                success: true,
                user: newUser
            };
        }
    } catch (error) {
        console.error("Google sign-in error:", error);
        return {
            success: false,
            error: "Authentication failed"
        };
    }
};