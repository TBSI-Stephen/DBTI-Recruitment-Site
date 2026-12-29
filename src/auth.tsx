import { useState } from "react";
import { post } from "./api";
import { Link, Logo, Password, CodeField, Submit, Notice, useAction, go, formData } from "./ui";
import { Flight } from "./Flight";

export function Auth({ path, refresh }: { path: string; refresh: () => Promise<void> }) {
  const signup = path === "/signup",
    login = path === "/login";
  const [email, setEmail] = useState("");
  const action = useAction();
  const query = new URLSearchParams(location.search);
  const next = query.get("next") || "";
  const dest = /^\/jobs\/\d+\/apply$/.test(next) ? next : "/dashboard";
  const suffix = dest === "/dashboard" ? "" : "?next=" + encodeURIComponent(dest);
  return (
    <div className="auth">
      <div className="authArt sky">
        <div className="kicker">TechIgnite careers</div>
        <h1>
          See where
          <br />
          you can <em>go.</em>
        </h1>
        <Flight />
      </div>
      <main>
        <div className="authForm">
          <Logo />
          <h1>{login ? "Welcome back" : signup ? "Create an account" : "Reset your password"}</h1>
          <p>
            {login
              ? "Sign in to track your applications."
              : signup
                ? "Keep your applications together, including roles you applied for as a guest."
                : "Use your verified email to set a new password."}
          </p>
          {login && query.has("reset") && (
            <p role="status">Password updated. Sign in with your new password.</p>
          )}
          <form
            onSubmit={(e) => {
              const data = formData(e);
              action.run(async () => {
                if (!login && data.get("confirm") !== data.get("password"))
                  throw Error("Your passwords don’t match.");
                await post(login ? "login" : signup ? "register" : "reset-password", data);
                await refresh();
                go(login || signup ? dest : "/login?reset=1");
              });
            }}
          >
            {signup && (
              <label>
                Full name (First name, Last name)
                <input required name="name" maxLength={100} autoComplete="name" />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                name="email"
                maxLength={100}
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <Password login={login} />
            {login ? (
              <Link className="link self-end" to="/forgot-password">
                Forgot password?
              </Link>
            ) : (
              <>
                <Password confirm />
                <CodeField key={email} email={email} purpose={signup ? "register" : "reset"} />
                {signup && (
                  <>
                    <Notice />
                    <label className="choice">
                      <input type="checkbox" name="consent" required value="yes" />I agree to the
                      use of my information for recruitment.
                    </label>
                  </>
                )}
              </>
            )}
            {action.alert}
            <Submit busy={action.busy}>
              {login ? "Sign in" : signup ? "Create account" : "Reset password"}
            </Submit>
          </form>
          <p>
            {login ? "New here? " : "Already have an account? "}
            <Link className="link" to={(login ? "/signup" : "/login") + suffix}>
              {login ? "Create an account" : "Sign in"}
            </Link>
          </p>
          <Link className="muted" to={suffix ? dest : "/#openings"}>
            ← Continue as a guest
          </Link>
        </div>
      </main>
    </div>
  );
}
