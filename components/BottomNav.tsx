'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, List, Settings, Users } from 'lucide-react';

const tabs = [
  { href: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/tracker', icon: List, label: 'Tracker' },
  { href: '/config', icon: Settings, label: 'Config' },
  { href: '/friends', icon: Users, label: 'Friends' },
] as const;

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 glass-strong border-t border-white/10 flex justify-around items-end pb-safe z-50"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)' }}>
      {tabs.map(({ href, icon: Icon, label }) => {
        const active = path === href;
        return (
          <Link key={href} href={href}
            className={`flex flex-col items-center gap-0.5 px-5 py-2.5 rounded-xl transition-colors min-w-[64px] ${active ? 'text-blue-400' : 'text-slate-500'}`}>
            <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
            <span className="text-[10px] font-semibold tracking-wide">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
