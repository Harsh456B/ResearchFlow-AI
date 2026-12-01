import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export default function LoginPage() {
  const configured = Boolean(getSupabasePublicConfig());
  return <main className="auth-page">
    <section className="auth-card" aria-labelledby="auth-title">
      <Link className="brand auth-brand" href="/login" aria-label="ResearchFlow AI home"><span className="brand-mark">r.</span><span>research<span className="brand-light">flow</span> <span className="auth-ai">AI</span></span></Link>
      <div className="auth-intro"><div className="eyebrow">YOUR RESEARCH, IN FOCUS</div><h1 id="auth-title">Welcome back</h1><p>Sign in to continue to your private research workspace.</p></div>
      {!configured && <p className="auth-setup" role="status">Supabase is not configured. Add your project URL and public key to <code>.env.local</code> to enable account access.</p>}
      <AuthForm mode="login" />
      <p className="auth-privacy">Your account and research records are protected by Supabase authentication and database row-level security.</p>
    </section>
  </main>;
}
