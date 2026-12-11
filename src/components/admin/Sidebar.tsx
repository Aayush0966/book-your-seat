'use client';

import { Film, LayoutDashboard, LogOut, Settings, Ticket, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { logOutAdmin } from '@/app/(admin)/admin/actions';
import Brand from '@/components/Brand';

const menu = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'movies', label: 'Movies', icon: Film },
  { id: 'bookings', label: 'Bookings', icon: Ticket },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activeItem, setActiveItem }: { activeItem: string; setActiveItem: (item: string) => void }) {
  const router = useRouter();

  async function signOut() {
    try {
      await logOutAdmin();
      router.refresh();
    } catch {
      toast.error('Sign-out failed. Please try again.');
    }
  }

  return (
    <aside className="sticky top-0 z-30 shrink-0 border-b border-line bg-panel md:h-screen md:w-56 md:border-b-0 md:border-r">
      <div className="flex items-center justify-between gap-3 border-b border-line p-4 md:block">
        <Brand />
        <p className="mt-3 hidden text-sm text-muted md:block">Cinema administration</p>
        <button className="cinema-button cinema-button-outline !min-h-9 md:hidden" onClick={signOut}><LogOut size={15} /> Sign out</button>
      </div>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto p-2 sm:p-3 md:flex-col">
        {menu.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={activeItem === id} onClick={() => setActiveItem(id)} className="cinema-option flex shrink-0 items-center gap-2 text-left">
            <Icon size={16} /> {label}
          </button>
        ))}
      </nav>
      <div className="hidden gap-2 border-t border-line p-3 md:grid">
        <Link href="/contact" className="rounded px-3 py-2 text-sm text-muted hover:text-ink">Help and support</Link>
        <button className="cinema-button cinema-button-outline justify-start" onClick={signOut}><LogOut size={16} /> Sign out</button>
      </div>
    </aside>
  );
}
