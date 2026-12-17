'use client'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import axios from 'axios'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, KeyRound, Loader2, Lock, Mail } from 'lucide-react'
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '../ui/input-otp'
import AuthShell, { Field, primaryButton } from '../auth/AuthShell'
import type { FilmArt } from '@/services/showServices'

const emailSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
})
const otpSchema = z.object({
    otp: z.string().min(6, 'Enter all 6 digits').max(6),
})
const passwordSchema = z
    .object({
        password: z.string().min(8, 'Password must be at least 8 characters').max(100),
        confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords don't match",
        path: ['confirmPassword'],
    })

type Step = 'email' | 'code' | 'password'

const COPY: Record<Step, [string, string]> = {
    email: ['Reset your password', "Enter your account email and we'll send you a 6-digit code."],
    code: ['Check your email', 'Enter the 6-digit code we just sent you.'],
    password: ['Choose a new password', 'Use at least 8 characters.'],
}

const post = async (step: Step, data: Record<string, unknown>) => {
    try {
        const response = await axios.post('/api/auth/forgot-password', { step, data })
        return { ok: true, message: response.data.message as string }
    } catch (error) {
        const message = axios.isAxiosError(error) ? error.response?.data?.error : null
        return { ok: false, message: (message as string) || 'Something went wrong. Please try again.' }
    }
}

const ForgotPassword = ({ data, films = [] }: { data: { code: string | null; email: string | null }; films?: FilmArt[] }) => {
    const [isLoading, setIsLoading] = useState(false)
    const [step, setStep] = useState<Step>(data?.email ? 'code' : 'email')
    const [email, setEmail] = useState(data?.email || '')
    const [code, setCode] = useState('')
    const [shown, setShown] = useState(false)
    const autoSubmitted = useRef(false)

    const emailForm = useForm<z.infer<typeof emailSchema>>({ defaultValues: { email: '' }, resolver: zodResolver(emailSchema) })
    const otpForm = useForm<z.infer<typeof otpSchema>>({ defaultValues: { otp: '' }, resolver: zodResolver(otpSchema) })
    const passwordForm = useForm<z.infer<typeof passwordSchema>>({
        defaultValues: { password: '', confirmPassword: '' },
        resolver: zodResolver(passwordSchema),
    })

    async function onEmailSubmit(values: z.infer<typeof emailSchema>) {
        setIsLoading(true)
        const res = await post('email', { email: values.email })
        setIsLoading(false)
        if (!res.ok) return toast.error(res.message)
        toast.success('Code sent. Check your inbox.')
        setEmail(values.email)
        setStep('code')
    }

    async function onOtpSubmit(values: z.infer<typeof otpSchema>) {
        setIsLoading(true)
        const res = await post('code', { email, code: values.otp })
        setIsLoading(false)
        if (!res.ok) return toast.error(res.message)
        // The server checks the same code again when the new password is set.
        setCode(values.otp)
        setStep('password')
    }

    async function onPasswordSubmit(values: z.infer<typeof passwordSchema>) {
        setIsLoading(true)
        const res = await post('password', { email, code, password: values.password })
        if (!res.ok) {
            setIsLoading(false)
            return toast.error(res.message)
        }
        toast.success('Password updated. Sign in with your new password.')
        setTimeout(() => (window.location.href = '/auth'), 1200)
    }

    // Links in the reset email carry the code: verify it straight away.
    useEffect(() => {
        if (!data?.code || !data?.email || autoSubmitted.current) return
        autoSubmitted.current = true
        otpForm.setValue('otp', String(data.code))
        onOtpSubmit({ otp: String(data.code) })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data])

    const stepIndex = ['email', 'code', 'password'].indexOf(step)
    const slot = 'h-12 w-11 rounded-xl border border-white/10 bg-white/[0.04] text-lg font-semibold text-white first:rounded-l-xl last:rounded-r-xl sm:h-14 sm:w-12'

    return (
        <AuthShell films={films}>
            <div className="mb-6 flex gap-1.5" aria-label={`Step ${stepIndex + 1} of 3`}>
                {[0, 1, 2].map((i) => (
                    <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= stepIndex ? 'bg-primary' : 'bg-white/10'}`} />
                ))}
            </div>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{COPY[step][0]}</h1>
            <p className="mb-8 mt-2 text-white/60">
                {COPY[step][1]}
                {step === 'code' && email && (
                    <>
                        {' '}
                        Sent to <span className="font-medium text-white">{email}</span>.
                    </>
                )}
            </p>

            <AnimatePresence mode="wait" initial={false}>
                <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                    {step === 'email' && (
                        <form className="space-y-5" onSubmit={emailForm.handleSubmit(onEmailSubmit)}>
                            <Field
                                label="Email"
                                icon={Mail}
                                type="email"
                                placeholder="you@example.com"
                                autoComplete="email"
                                disabled={isLoading}
                                error={emailForm.formState.errors.email?.message}
                                {...emailForm.register('email')}
                            />
                            <button type="submit" className={primaryButton} disabled={isLoading}>
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                                {isLoading ? 'Sending…' : 'Send code'}
                                {!isLoading && <ArrowRight className="h-4 w-4" />}
                            </button>
                        </form>
                    )}

                    {step === 'code' && (
                        <form className="space-y-5" onSubmit={otpForm.handleSubmit(onOtpSubmit)}>
                            <InputOTP maxLength={6} value={otpForm.watch('otp')} onChange={(v) => otpForm.setValue('otp', v)} containerClassName="justify-center gap-2">
                                <InputOTPGroup className="gap-2">
                                    {[0, 1, 2].map((i) => (
                                        <InputOTPSlot key={i} index={i} className={slot} />
                                    ))}
                                </InputOTPGroup>
                                <InputOTPSeparator className="text-white/25" />
                                <InputOTPGroup className="gap-2">
                                    {[3, 4, 5].map((i) => (
                                        <InputOTPSlot key={i} index={i} className={slot} />
                                    ))}
                                </InputOTPGroup>
                            </InputOTP>
                            {otpForm.formState.errors.otp && <p className="text-center text-xs text-[#ff8a7d]">{otpForm.formState.errors.otp.message}</p>}
                            <button type="submit" className={primaryButton} disabled={isLoading}>
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                                {isLoading ? 'Checking…' : 'Verify code'}
                            </button>
                            <button
                                type="button"
                                disabled={isLoading}
                                onClick={() => onEmailSubmit({ email })}
                                className="w-full text-center text-sm text-white/55 transition hover:text-white"
                            >
                                Didn&apos;t get it? Send a new code
                            </button>
                        </form>
                    )}

                    {step === 'password' && (
                        <form className="space-y-4" onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}>
                            <Field
                                label="New password"
                                icon={Lock}
                                type={shown ? 'text' : 'password'}
                                autoComplete="new-password"
                                error={passwordForm.formState.errors.password?.message}
                                {...passwordForm.register('password')}
                            />
                            <Field
                                label="Confirm new password"
                                icon={Lock}
                                type={shown ? 'text' : 'password'}
                                autoComplete="new-password"
                                error={passwordForm.formState.errors.confirmPassword?.message}
                                {...passwordForm.register('confirmPassword')}
                            />
                            <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-white/60">
                                <input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} className="h-4 w-4 accent-[#e74c3c]" />
                                Show passwords
                            </label>
                            <button type="submit" className={primaryButton} disabled={isLoading}>
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                                {isLoading ? 'Saving…' : 'Save new password'}
                            </button>
                        </form>
                    )}
                </motion.div>
            </AnimatePresence>

            <Link href="/auth" className="mt-8 inline-flex items-center gap-1.5 self-center text-sm text-white/55 transition hover:text-white">
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
            </Link>
        </AuthShell>
    )
}

export default ForgotPassword
