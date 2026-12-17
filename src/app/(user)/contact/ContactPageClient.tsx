'use client'

import React, { useState } from 'react'
import axios from 'axios'
import Link from 'next/link'
import { Mail, MapPin, Clock, ArrowRight, CheckCircle, Star, Loader2, HelpCircle } from 'lucide-react'
import { SITE } from '@/lib/site'
import { EMAIL_RE } from '@/lib/validation'

type Fields = { name: string; email: string; message: string }
type Errors = Partial<Record<keyof Fields, string>>

const validate = (f: Fields): Errors => {
  const e: Errors = {}
  if (!f.name.trim()) e.name = 'Please enter your name.'
  if (!f.email.trim()) e.email = 'Please enter your email.'
  else if (!EMAIL_RE.test(f.email.trim())) e.email = 'That email address doesn’t look right.'
  if (f.message.trim().length < 10) e.message = 'Please write at least 10 characters.'
  return e
}

const inputClass =
  'w-full rounded-lg border bg-white/5 px-4 py-2.5 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 aria-[invalid=true]:border-primary aria-[invalid=true]:ring-primary/30 border-white/10 focus:border-primary/70 focus:ring-primary/30'

const ContactPageClient = () => {
  const [form, setForm] = useState<Fields>({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sendError, setSendError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const update = (key: keyof Fields, value: string) => {
    const next = { ...form, [key]: value }
    setForm(next)
    if (touched) setErrors(validate(next))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) {
      document.getElementById(`contact-${Object.keys(found)[0]}`)?.focus()
      return
    }
    setIsSubmitting(true)
    setSendError('')
    try {
      await axios.post('/api/contact', form)
      setSubmitted(true)
    } catch (error) {
      const msg = axios.isAxiosError(error) ? error.response?.data?.error : null
      setSendError(msg || 'We couldn’t send your message right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const cards = [
    {
      icon: <Mail className="h-6 w-6" />,
      title: 'Email',
      content: (
        <a href={`mailto:${SITE.email}`} className="break-all text-white/80 hover:text-white">
          {SITE.email}
        </a>
      ),
    },
    { icon: <MapPin className="h-6 w-6" />, title: 'Based in', content: SITE.location },
    { icon: <Clock className="h-6 w-6" />, title: 'Replies', content: `Usually ${SITE.replyTime}.` },
  ]

  const errorText = (key: keyof Fields) =>
    errors[key] ? (
      <p id={`contact-${key}-error`} className="mt-1.5 text-sm text-[#ff8a7d]">
        {errors[key]}
      </p>
    ) : null

  return (
    <div className="min-h-screen bg-[#0c0708] text-white">
      <section className="relative overflow-hidden px-4 pb-20 pt-28 md:px-8 md:pt-32">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.12),transparent_65%)]" />
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-primary/10 blur-3xl"></div>

        <div className="container relative z-10 mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <div className="mb-2 flex items-center justify-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Get in touch</p>
            </div>
            <h1 className="text-3xl font-black tracking-tight md:text-4xl">Contact us</h1>
            <p className="mx-auto mt-2 max-w-xl text-white/60">
              Found a bug, have feedback on the booking flow, or want to know how something was built? Send a message.
            </p>
          </div>

          <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {cards.map((card) => (
              <div key={card.title} className="rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
                <div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-white/5 text-primary ring-1 ring-white/10">{card.icon}</div>
                <h2 className="mb-2 text-lg font-semibold text-white">{card.title}</h2>
                <div className="text-white/60">{card.content}</div>
              </div>
            ))}
          </div>

          <p className="mb-10 flex items-center justify-center gap-2 text-center text-sm text-white/55">
            <HelpCircle className="h-4 w-4 text-primary" />
            Questions about booking or payments? The{' '}
            <Link href="/faqs" className="font-medium text-primary hover:underline">
              FAQs
            </Link>{' '}
            may already answer them.
          </p>

          <div className="mx-auto max-w-2xl rounded-2xl bg-white/5 p-8 ring-1 ring-white/10">
            {submitted ? (
              <div className="py-8 text-center" role="status">
                <CheckCircle className="mx-auto mb-4 h-12 w-12 text-primary" />
                <h2 className="mb-2 text-xl font-semibold text-white">Message sent</h2>
                <p className="text-white/60">{`Thanks, ${form.name.trim().split(' ')[0]}. You'll hear back ${SITE.replyTime}.`}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="mb-2 text-center">
                  <h2 className="mb-2 text-2xl font-bold tracking-tight text-white">Send a message</h2>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="mb-2 block text-sm font-medium text-white/70">
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => update('name', e.target.value)}
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      placeholder="Your name"
                      className={inputClass}
                    />
                    {errorText('name')}
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="mb-2 block text-sm font-medium text-white/70">
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                    {errorText('email')}
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-message" className="mb-2 block text-sm font-medium text-white/70">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={form.message}
                    onChange={(e) => update('message', e.target.value)}
                    aria-invalid={!!errors.message}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    placeholder="How can we help?"
                    className={inputClass}
                  />
                  {errorText('message')}
                </div>
                {sendError && (
                  <p role="alert" className="rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm text-[#ffb3aa]">
                    {sendError}{' '}
                    <a href={`mailto:${SITE.email}`} className="font-semibold underline">
                      Email {SITE.email}
                    </a>
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-dark-primary disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  {isSubmitting ? 'Sending…' : 'Send message'}
                  {!isSubmitting && <ArrowRight className="h-5 w-5" />}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

export default ContactPageClient
