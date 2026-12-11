'use client';

import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Clock3, Mail, MapPin } from 'lucide-react';

const supportEmail = 'aayushx699@gmail.com';

export default function ContactPageClient() {
  const [opened, setOpened] = useState(false);

  function compose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = encodeURIComponent('BookYourSeat support');
    const body = encodeURIComponent(`${data.get('message')}\n\nFrom ${data.get('name')} (${data.get('email')})`);
    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
    setOpened(true);
  }

  return (
    <main className="cinema-wrap min-h-[65vh] py-10 sm:py-14">
      <h1 className="display-type mb-4 text-6xl leading-none sm:text-7xl">Contact</h1>
      <p className="text-muted">Get help with a booking, payment or ticket.</p>
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
        <div className="cinema-panel self-start divide-y divide-line px-5 sm:px-7">
          <div className="flex gap-3 py-5">
            <Mail size={20} className="shrink-0 text-primary" />
            <div><p className="font-bold">Email support</p><a href={`mailto:${supportEmail}`} className="mt-1 block break-all text-sm text-muted hover:text-ink">{supportEmail}</a></div>
          </div>
          <div className="flex gap-3 py-5">
            <MapPin size={20} className="shrink-0 text-primary" />
            <div><p className="font-bold">Location</p><a href="https://www.google.com/maps/search/?api=1&query=Itahari%2C+Sunsari%2C+Nepal" className="mt-1 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">Itahari, Sunsari, Nepal <ArrowUpRight size={14} /></a></div>
          </div>
          <div className="flex gap-3 py-5">
            <Clock3 size={20} className="shrink-0 text-primary" />
            <div><p className="font-bold">Booking questions</p><p className="mt-1 text-sm text-muted">Include your booking ID so we can look it up.</p></div>
          </div>
        </div>
        <form className="cinema-panel grid gap-4 p-5 sm:p-7" onSubmit={compose}>
          <h2 className="display-type text-3xl">Write to us</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-bold">Name <input className="cinema-field" name="name" autoComplete="name" maxLength={100} required /></label>
            <label className="grid gap-1.5 text-sm font-bold">Email <input className="cinema-field" name="email" type="email" autoComplete="email" required /></label>
          </div>
          <label className="grid gap-1.5 text-sm font-bold">Message <textarea className="cinema-field min-h-28 resize-y" name="message" maxLength={2000} required /></label>
          <button className="cinema-button cinema-button-primary justify-self-start" type="submit">Open email draft <ArrowUpRight size={16} /></button>
          {opened && <p role="status" className="text-sm text-muted">Send your draft from your email app, or email us directly using the address above.</p>}
        </form>
      </div>
    </main>
  );
}
