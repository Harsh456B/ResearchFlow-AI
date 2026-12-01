import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/auth-actions";
import { requireUser } from "@/lib/supabase/auth";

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

const manuscripts = [
  { initials: "MC", color: "lavender", title: "Mapping the uncharted: a systematic review of coastal resilience frameworks", journal: "Nature Climate Change", status: "Under review", statusTone: "blue", date: "Dec 10, 2026", task: "Revise methods section" },
  { initials: "NP", color: "peach", title: "Neural plasticity in adult hippocampal neurogenesis", journal: "Journal of Neuroscience", status: "Revision requested", statusTone: "amber", date: "Dec 14, 2026", task: "Address reviewer 2 comments" },
  { initials: "SE", color: "mint", title: "Social determinants of health in urban environments", journal: "The Lancet Public Health", status: "Drafting", statusTone: "gray", date: "Dec 22, 2026", task: "Finalize literature review" },
];

export function Dashboard() {
  return <Workspace active="Dashboard">
    <section className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> TUESDAY, DECEMBER 1, 2026 · SAMPLE DATA</div><h1>Good morning, Harsh <span className="wave">✳</span></h1><p className="welcome-sub">Here’s what’s happening across your research today.</p></div><Link className="primary-button" href="/manuscripts/new"><span>＋</span> New manuscript</Link></section>
    <section className="stats-grid" aria-label="Research overview">
      <article className="stat-card"><div className="stat-top"><span>Active manuscripts</span><span className="stat-symbol purple">▤</span></div><div className="stat-number">08 <span className="stat-change positive">↗ 2</span></div><div className="stat-foot">Across 5 journals</div><div className="mini-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></article>
      <article className="stat-card"><div className="stat-top"><span>In peer review</span><span className="stat-symbol blue">◉</span></div><div className="stat-number">03</div><div className="stat-foot">Across 2 journals</div><div className="stat-progress"><span style={{ width: "58%" }} /></div></article>
      <article className="stat-card"><div className="stat-top"><span>Open tasks</span><span className="stat-symbol orange">☷</span></div><div className="stat-number">12 <span className="stat-change neutral">4 due soon</span></div><div className="stat-foot">3 completed this week</div><div className="task-dots"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></article>
      <article className="stat-card deadline-stat"><div className="stat-top"><span>Next deadline</span><span className="stat-symbol rose">◷</span></div><div className="stat-number date-number">Dec 10 <span className="stat-change soon">in 9 days</span></div><div className="stat-foot">Coastal resilience review</div><div className="deadline-line"><i /></div></article>
    </section>

    <section className="content-grid">
      <div className="panel manuscripts-panel"><div className="panel-heading"><div><h2>Your manuscripts</h2><p>Keep your research moving forward.</p></div><Link href="/manuscripts" className="text-link">View all <span>→</span></Link></div>
        <div className="table-wrap"><table><thead><tr><th>MANUSCRIPT</th><th>STATUS</th><th>NEXT DEADLINE</th><th></th></tr></thead><tbody>{manuscripts.map((paper) => <tr key={paper.initials}><td><div className="paper-cell"><span className={`paper-icon ${paper.color}`}>{paper.initials}</span><span className="paper-info"><strong>{paper.title}</strong><small>{paper.journal}</small></span></div></td><td><span className={`status-pill ${paper.statusTone}`}><i />{paper.status}</span></td><td><span className="date-cell">▦ &nbsp;{paper.date}</span></td><td><button className="row-menu" aria-label={`More options for ${paper.title}`} type="button">···</button></td></tr>)}</tbody></table></div>
        <div className="table-footer"><span>Showing <strong>3</strong> of <strong>8</strong> manuscripts</span><Link href="/manuscripts">See all manuscripts <span>→</span></Link></div>
      </div>
      <aside className="right-column">
        <div className="panel activity-panel"><div className="panel-heading compact"><div><h2>Coming up</h2><p>Your next few milestones.</p></div><Link href="/deadlines" className="small-link">All <span>→</span></Link></div><div className="agenda"><div className="agenda-day"><span className="day-date today">02</span><span className="day-label">WED</span></div><div className="agenda-entry"><span className="agenda-dot lavender-dot" /><div><strong>Submit revised manuscript</strong><small>Neural plasticity · J. Neuroscience</small></div><span className="agenda-time">10:00</span></div></div><div className="agenda"><div className="agenda-day"><span className="day-date">05</span><span className="day-label">SAT</span></div><div className="agenda-entry"><span className="agenda-dot green-dot" /><div><strong>Co-author check-in</strong><small>Coastal resilience review</small></div><span className="agenda-time">14:30</span></div></div><div className="agenda"><div className="agenda-day"><span className="day-date">10</span><span className="day-label">THU</span></div><div className="agenda-entry"><span className="agenda-dot orange-dot" /><div><strong>Revision deadline</strong><small>Coastal resilience · Nature CC</small></div><span className="agenda-time">—</span></div></div></div>
        <div className="assistant-card"><div className="assistant-orb">✳</div><div className="assistant-label">RESEARCHFLOW AI</div><h3>Turn feedback into<br />a clear next step.</h3><p>Draft revision tasks from reviewer comments, ready for your review.</p><Link href="/reviewer-assistant" className="assistant-link">Explore assistant <span>→</span></Link><span className="assistant-decoration">✳</span></div>
      </aside>
    </section>
    <footer className="dashboard-footer"><span>✦ &nbsp;Small steps make meaningful research.</span><span>Sample workspace <i /></span></footer>
  </Workspace>;
}

export function SectionPage({ title, description }: { title: string; description: string }) {
  return <Workspace active={title}><div className="section-heading"><div className="eyebrow">RESEARCHFLOW WORKSPACE</div><h1>{title}</h1><p>{description}</p></div><div className="empty-panel"><div className="empty-mark">✳</div><h2>This section is ready for the next phase</h2><p>The application foundation is in place. Data, account access, and live integrations will be added in later build phases.</p><span className="demo-tag">Foundation preview</span></div></Workspace>;
}
