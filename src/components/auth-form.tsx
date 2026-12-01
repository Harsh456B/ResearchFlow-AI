"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthActionState } from "@/app/auth-actions";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const action = mode === "login" ? signIn : signUp;
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(action, {});
  const registering = mode === "register";

  return (
    <form className="auth-form" action={formAction}>
      {registering && <div className="auth-field">
        <label htmlFor="name">Name <span>Optional</span></label>
        <input id="name" name="name" type="text" autoComplete="name" maxLength={80} />
      </div>}
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={320} />
      </div>
      <div className="auth-field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} required minLength={8} maxLength={72} />
        {registering && <small>Use at least 8 characters.</small>}
      </div>
      {registering && <div className="auth-field">
        <label htmlFor="confirmPassword">Confirm password</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
      </div>}
      {state.error && <p className="auth-message error" role="alert">{state.error}</p>}
      {state.notice && <p className="auth-message notice" role="status">{state.notice}</p>}
      <button className="primary-button auth-submit" type="submit" disabled={pending}>
        {pending ? "Please wait…" : registering ? "Create account" : "Sign in"}
      </button>
      <p className="auth-switch">
        {registering ? "Already have an account? " : "New to ResearchFlow AI? "}
        <Link href={registering ? "/login" : "/register"}>{registering ? "Sign in" : "Create an account"}</Link>
      </p>
    </form>
  );
}
