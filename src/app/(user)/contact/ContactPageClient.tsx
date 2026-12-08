'use client'

import React, { useState } from 'react'
import { Phone, MapPin, Clock, ArrowRight, CheckCircle, Star } from 'lucide-react'


const ContactPageClient = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    await new Promise(resolve => setTimeout(resolve, 1500))
    setSubmitted(true)
    setIsSubmitting(false)
  }

  return (
    <div className="min-h-screen bg-[#0c0708] text-white">
      <section className="relative overflow-hidden px-4 pb-20 pt-28 md:px-8 md:pt-32">
        {/* Decorative elements, like home */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(231,76,60,0.12),transparent_65%)]" />
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-primary/10 blur-3xl"></div>

        <div className="container relative z-10 mx-auto max-w-7xl">
          {/* Header Section */}
          <div className="mb-12 text-center">
            <div className="mb-2 flex items-center justify-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-primary">Get in touch</h2>
            </div>
            <h1 className="text-3xl font-black tracking-tight md:text-4xl">
              Contact Us
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-white/60">
              Have questions? Our team is here to help. Reach out to us using any of the methods below.
            </p>
          </div>

          {/* Contact Information Cards */}
          <div className="mb-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: <MapPin className="w-6 h-6" />,
                title: "Location",
                content: "123 Movie Street\nCinema District\nLos Angeles, CA 90028"
              },
              {
                icon: <Phone className="w-6 h-6" />,
                title: "Contact",
                content: "Main: (555) 123-4567\nToll-free: 1-800-MOVIES\nSupport: (555) 987-6543"
              },
              {
                icon: <Clock className="w-6 h-6" />,
                title: "Business Hours",
                content: "Monday - Friday: 9AM - 10PM\nSaturday: 10AM - 11PM\nSunday: 10AM - 9PM"
              }
            ].map((card, index) => (
              <div
                key={index}
                className="rounded-2xl bg-white/5 p-8 ring-1 ring-white/10"
              >
                <div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-white/5 text-primary ring-1 ring-white/10">
                  {card.icon}
                </div>
                <h3 className="mb-3 text-xl font-semibold text-white">
                  {card.title}
                </h3>
                <p className="whitespace-pre-line text-white/60">
                  {card.content}
                </p>
              </div>
            ))}
          </div>

          {/* Contact Form */}
          <div className="mx-auto mb-14 max-w-2xl rounded-2xl bg-white/5 p-8 ring-1 ring-white/10">
            {submitted ? (
              <div className="py-8 text-center">
                <CheckCircle className="mx-auto mb-4 h-12 w-12 text-primary" />
                <h3 className="mb-2 text-xl font-semibold text-white">
                  Message Sent Successfully
                </h3>
                <p className="text-white/60">
                  We&apos;ll get back to you within 24 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="mb-8 text-center">
                  <h2 className="mb-2 text-2xl font-bold tracking-tight text-white">
                    Send us a message
                  </h2>
                  <p className="text-white/60">
                    Fill out the form below and we&apos;ll respond promptly.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-white/70">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder:text-white/40 focus:border-primary/70 focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-white/70">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder:text-white/40 focus:border-primary/70 focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-white/70">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="How can we help?"
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder:text-white/40 focus:border-primary/70 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-dark-primary disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <span>Sending...</span>
                    ) : (
                      <span className="flex items-center justify-center">
                        Send Message
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Map Section */}
          <div className="flex h-[400px] items-center justify-center rounded-2xl bg-white/5 p-8 text-center ring-1 ring-white/10">
            <p className="text-white/60">
              Interactive Map Coming Soon
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default ContactPageClient
