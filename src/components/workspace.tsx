import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/auth-actions";
import { requireUser } from "@/lib/supabase/auth";
import { DashboardContent } from "@/components/dashboard-content";

const navigation = [
  { label: "Dashboard", href: "/", icon: "⌂" },
  { label: "Manuscripts", href: "/manuscripts", icon: "▤" },
  { label: "Citations", href: "/citations", icon: "❝" },
  { label: "Submissions", href: "/submissions", icon: "↗" },
  { label: "AI Reviewer Assistant", href: "/reviewer-assistant", icon: "✳" },
  { label: "Deadlines", href: "/deadlines", icon: "◷" },
  { label: "Settings", href: "/settings", icon: "⚙" },
];

export async function Workspace({ active, children }: { active: string; children: ReactNode }) {
  const user = await requireUser();
  const initials = (user.email.split("@")[0].slice(0, 2) || "R").toUpperCase();
  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Link href="/" className="brand" aria-label="ResearchFlow home">
          <span className="brand-mark">r.</span>
          <span>research<span className="brand-light">flow</span></span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={`nav-item ${active === item.label ? "active" : ""}`} aria-current={active === item.label ? "page" : undefined}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span><span className="nav-label">{item.label}</span>
              {item.label === "AI Reviewer Assistant" && <span className="nav-new">NEW</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-icon">✦</div><strong>Your research, in focus</strong><p>A calmer way to move every paper forward.</p></div>
          <button className="profile-button" type="button" aria-label="Account menu">
            <span className="avatar">{initials}</span><span className="profile-copy"><strong>{user.email}</strong><small>Personal workspace</small></span><span className="profile-more">···</span>
          </button>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark">r.</span> research<span className="brand-light">flow</span></div>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong></div>
          <div className="top-actions"><button className="icon-button search-button" aria-label="Search workspace" type="button">⌕</button><button className="icon-button" aria-label="Notifications" type="button">♧<i /></button><span className="top-avatar" aria-label={user.email}>{initials}</span><form action={signOut}><button className="logout-button" type="submit" aria-label="Sign out" title="Sign out">↪</button></form></div>
        </header>
        <main className="page-content" id="main-content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}

export function Dashboard() {
  return <Workspace active="Dashboard"><DashboardContent /></Workspace>;
}

export function SectionPage({ title, description }: { title: string; description: string }) {
  return <Workspace active={title}><div className="section-heading"><div className="eyebrow">RESEARCHFLOW WORKSPACE</div><h1>{title}</h1><p>{description}</p></div><div className="empty-panel"><div className="empty-mark">✳</div><h2>This section is ready for the next phase</h2><p>The application foundation is in place. Data, account access, and live integrations will be added in later build phases.</p><span className="demo-tag">Foundation preview</span></div></Workspace>;
}
