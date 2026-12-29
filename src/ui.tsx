import { useState, type ReactNode, type FormEvent } from "react";
import { Icon } from "./icons";
import { post, type Profile } from "./api";
export const base = import.meta.env.BASE_URL.replace(/\/$/, "");
export const current = () => location.pathname.slice(base.length).replace(/\/$/, "") || "/";
export function go(path: string) {
  history.pushState({}, "", base + path);
  window.dispatchEvent(new Event("popstate"));
}
export function Link({
  to,
  children,
  className = "",
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={base + to}
      className={className}
      onClick={(e) => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
          e.preventDefault();
          go(to);
        }
      }}
    >
      {children}
    </a>
  );
}
export const Logo = () => (
  <Link to="/" className="logo">
    <img src={base + "/techignite-logo.png"} alt="TechIgnite careers" />
  </Link>
);
export const message = (e: unknown) => (e instanceof Error ? e.message : "Please try again.");
export const date = (s: string) =>
  new Date(s + "T00:00:00").toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return {
    busy,
    run,
    error,

    alert: error ? <p role="alert">{error}</p> : null,
  };
}
export function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button disabled={busy} className="btn" type="submit">
      {busy ? "Please wait…" : children}
      <Icon name="arrow" size={18} />
    </button>
  );
}
export function RetentionNotice() {
  return (
    <p>
      After 30 days without an active application, your portal profile and access to past
      applications are deleted. Recruitment keeps its application records and uploaded files.
    </p>
  );
}
export function Notice() {
  return (
    <details className="privacy">
      <summary>How we use your information</summary>
      <p>
        TechIgnite uses your information to review your application, contact you about recruitment
        and provide access to your application history. Only choose future opportunities if you want
        recruiters to consider your profile for other roles.
      </p>
      <RetentionNotice />
    </details>
  );
}
export function CodeField({
  email,
  purpose,
}: {
  email: string;
  purpose: "apply" | "register" | "reset";
}) {
  const action = useAction();
  const [sent, setSent] = useState(false);
  function send() {
    const form = new FormData();
    form.set("email", email);
    form.set("purpose", purpose);
    action.run(async () => {
      await post(purpose === "reset" ? "forgot-password" : "code", form);
      setSent(true);
    });
  }
  return (
    <div className="verify">
      <div className="line">
        <strong>Verify your email</strong>
        <button className="link" type="button" disabled={!email || action.busy} onClick={send}>
          {action.busy ? "Sending…" : sent ? "Resend code" : "Send code"}
        </button>
      </div>
      <p role="status">
        {sent
          ? "Check " + email + " for a code. It expires in 10 minutes."
          : "Send a code to the address above and enter it here."}
      </p>
      <input
        name="code"
        required
        autoComplete="one-time-code"
        placeholder="Verification code"
        aria-label="Verification code"
        maxLength={32}
      />
      {action.alert}
    </div>
  );
}
export function ContactFields({
  me,
  applying = false,
}: {
  me: Profile | null;
  applying?: boolean;
}) {
  const [email, setEmail] = useState(me?.email || "");
  const today = new Date();
  const min = new Date(+today - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return (
    <>
      <div className="fields">
        <label>
          Full name (First Name, Last Name)
          <input name="name" autoComplete="name" required defaultValue={me?.name} maxLength={100} />
        </label>
        <label>
          Mobile number
          <input
            name="mobile"
            autoComplete="tel"
            type="tel"
            pattern="[0-9]+"
            inputMode="numeric"
            title="Enter digits only"
            placeholder="Digits only"
            required
            maxLength={15}
            defaultValue={me?.mobile}
          />
        </label>
        <label>
          Email address
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={100}
            readOnly={!applying}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Residential address
          <input
            name="street"
            maxLength={200}
            autoComplete="street-address"
            defaultValue={me?.street}
          />
        </label>
        <label>
          Online profile (optional)
          <input
            type="url"
            name="online_profile"
            placeholder="https://"
            pattern="^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/[^\s]*)?$"
            maxLength={200}
            defaultValue={me?.online_profile}
          />
        </label>
        <label>
          Gender (optional)
          <select name="gender" defaultValue={me?.gender || ""}>
            <option value="">Prefer not to say</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
      </div>
      {applying && (!me || email.trim().toLowerCase() !== me.email) && (
        <>
          <CodeField key={email} email={email} purpose="apply" />
          {me && (
            <p>This application stays in your current account. Your sign-in email won’t change.</p>
          )}
        </>
      )}
      <h3>Employment preferences</h3>
      <div className="fields">
        <label>
          Available start date
          <input
            name="availability"
            type="date"
            min={min}
            defaultValue={me?.availability && me.availability >= min ? me.availability : ""}
          />
        </label>
        <label>
          Expected salary (₱)
          <input
            name="salary_expected"
            type="number"
            min="0"
            step="0.01"
            placeholder="Amount in PHP"
            defaultValue={me?.salary_expected}
          />
        </label>
      </div>
    </>
  );
}
export function Password({
  confirm = false,
  login = false,
}: {
  confirm?: boolean;
  login?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <label>
      {confirm ? "Confirm password" : "Password"}
      <span className="password">
        <input
          type={show ? "text" : "password"}
          required
          name={confirm ? "confirm" : "password"}
          autoComplete={login ? "current-password" : "new-password"}
          minLength={login ? 1 : 12}
          maxLength={128}
          placeholder={login ? "" : "At least 12 characters"}
        />
        <button type="button" onClick={() => setShow(!show)}>
          {show ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );
}
export function formData(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return new FormData(e.currentTarget);
}
