import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export default function RegisterPage() {
  const configured = Boolean(getSupabasePublicConfig());
  return <main className="auth-page">
    <section className="auth-card" aria-labelledby="auth-title">
      <Link className="brand auth-brand" href="/register" aria-label="ResearchFlow AI home"><span className="brand-mark">r.</span><span>research<span className="brand-light">flow</span> <span className="auth-ai">AI</span></span></Link>
      <div className="auth-intro"><div className="eyebrow">PRIVATE RESEARCH WORKSPACE</div><h1 id="auth-title">Create your account</h1><p>Set up your personal space to track manuscripts and publication milestones.</p></div>
      {!configured && <p className="auth-setup" role="status">Supabase is not configured. Add your project URL and public key to <code>.env.local</code> to enable account access.</p>}
      <AuthForm mode="register" />
      <p className="auth-privacy">Use a private pilot Supabase project. Do not add confidential manuscript content until provider and data-handling details have been reviewed.</p>
    </section>
  </main>;
}
