"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Boxes, ScrollText, Shield } from "lucide-react";

const links = [
  { href: "/", label: "Hangar", icon: Boxes },
  { href: "/build", label: "Build", icon: Shield },
  { href: "/sheet", label: "Sheet", icon: ScrollText },
  { href: "/rules", label: "Rules", icon: BookOpen },
];

export function AppHeader() {
  const pathname = usePathname();
  return <><a className="skip-link" href="#main-content">Skip to content</a><header className="app-header">
    <Link href="/" className="brand" aria-label="Shell Hangar home"><span className="brand-mark" aria-hidden="true">S</span><span>Shell Hangar</span></Link>
    <nav className="primary-nav" aria-label="Primary navigation">
      {links.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`nav-link${active ? " active" : ""}`}><Icon size={15} aria-hidden="true" /><span>{label}</span></Link>;
      })}
    </nav>
  </header></>;
}
