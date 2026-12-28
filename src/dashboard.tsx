import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { post, type Profile, type Application } from "./api";
import { date, go, Link, Logo, Submit, ContactFields, formData, useAction } from "./ui";

const menus: [IconName, string, string, [string, string][]?][] = [
  ["home", "Overview", "/dashboard"],
  [
    "briefcase",
    "Jobs",
    "/jobs",
    [
      ["Explore jobs", "/jobs"],
      ["My applications", "/applications"],
    ],
  ],
  ["calendar", "Schedule & Assessments", "/schedule"],
  [
    "user",
    "Profile",
    "/profile",
    [
      ["Personal information", "/profile"],
      ["My documents", "/documents"],
      ["Account settings", "/settings"],
    ],
  ],
  ["book", "Company Resources", "/resources"],
  ["check", "DVIBE", "/dvibe", [["Onboarding roadmap", "/dvibe"]]],
];
const previews: Record<string, string[]> = {
  "/schedule": ["Calendar & availability", "Lark interviews", "Online examinations"],
  "/resources": ["Company videos", "Applicant guides", "Company documents"],
  "/dvibe": ["Welcome & orientation", "Employment requirements", "Onboarding activities"],
};
export function Preview({ path }: { path: string }) {
  return (
    <div className="wrap compact">
      <div className="kicker">Preview · Coming soon</div>
      <h1>{menus.find((m) => m[2] === path)?.[1]}</h1>
      <div className="cards mt-8">
        {previews[path].map((t) => (
          <section className="card" key={t}>
            <Icon name={path === "/schedule" ? "calendar" : "book"} />
            <h3>{t}</h3>
          </section>
        ))}
      </div>
    </div>
  );
}
export function Workspace({
  path,
  me,
  children,
  refresh,
}: {
  path: string;
  me: Profile;
  children: ReactNode;
  refresh: () => Promise<void>;
}) {
  const [mobile, setMobile] = useState(false);
  const action = useAction();
  const active = (url: string) => path === url || path.startsWith(url + "/");
  return (
    <div className="workspace">
      {mobile && (
        <button aria-label="Close navigation" className="shade" onClick={() => setMobile(false)} />
      )}
      <aside className={mobile ? "show" : ""}>
        <Logo />
        <div className="kicker">Applicant portal</div>
        <nav>
          {menus.map(([icon, title, url, subs]) => {
            if (url === "/dvibe" && !me.dvibe) return null;
            const label = (
              <>
                <Icon name={icon} size={18} />
                {title}
              </>
            );
            return subs ? (
              <details
                key={url}
                open={
                  subs.some(([, link]) => active(link)) ||
                  (path === "/dashboard" && url === "/jobs")
                }
              >
                <summary>
                  {label}
                  <Icon name="chevron" size={15} />
                </summary>
                {subs.map(([t, l]) => (
                  <Link key={l} className={active(l) ? "sub selected" : "sub"} to={l}>
                    {t}
                  </Link>
                ))}
              </details>
            ) : (
              <Link key={url} className={active(url) ? "selected" : ""} to={url}>
                {label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={() =>
            action.run(async () => {
              await post("logout");
              location.replace(import.meta.env.BASE_URL);
            })
          }
        >
          <Icon name="logout" />
          Sign out
        </button>
      </aside>
      <main>
        <header>
          <button className="mobile" aria-label="Menu" onClick={() => setMobile(true)}>
            <Icon name="menu" />
          </button>
          <Link to="/dashboard" className="muted">
            My workspace
          </Link>
          <button
            className="link ml-auto"
            disabled={action.busy}
            onClick={() => action.run(refresh)}
          >
            Refresh
          </button>
          <Link to="/settings" className="avatar">
            {me.name[0]?.toUpperCase()}
          </Link>
        </header>
        {action.alert}
        {children}
      </main>
    </div>
  );
}
function Timeline({ a }: { a: Application }) {
  return (
    <ol className="timeline">
      <li className="done">
        <span>
          <Icon name="check" size={15} />
        </span>
        <div>
          Application submitted<small>{date(a.submitted)}</small>
        </div>
      </li>
      {a.steps.map((s, i) => (
        <li
          key={i}
          className={
            s.failed
              ? "failed"
              : s.current
                ? "now"
                : a.steps[i + 1]?.failed
                  ? "reached"
                  : s.date
                    ? "done"
                    : ""
          }
          aria-current={s.current ? "step" : undefined}
        >
          <span>
            {s.failed ? (
              "×"
            ) : s.current || a.steps[i + 1]?.failed ? (
              "●"
            ) : s.date ? (
              <Icon name="check" size={15} />
            ) : null}
          </span>
          <div>
            {s.name} {s.current && <b>Current</b>}
            {s.date && <small>{date(s.date)}</small>}
          </div>
        </li>
      ))}
    </ol>
  );
}
function Applications({ apps, overview = false }: { apps: Application[]; overview?: boolean }) {
  return (
    <section className="card">
      {overview && (
        <div className="line">
          <h3>My applications</h3>
          <Link className="link" to="/applications">
            View all →
          </Link>
        </div>
      )}
      {!apps.length && (
        <>
          <p>You haven’t applied for a role yet.</p>
          <Link className="link" to="/jobs">
            Explore jobs →
          </Link>
        </>
      )}
      {apps.map((a) => (
        <Link className="record" key={a.id} to={"/applications/" + a.id}>
          <div>
            <strong>{a.job}</strong>
            <small>
              Applied {date(a.submitted)} · #{a.id}
            </small>
          </div>
          <span className={a.failed ? "tag red" : "tag"}>
            {a.failed ? "× " : ""}
            {a.stage}
          </span>
          <Icon name="chevron" size={16} />
        </Link>
      ))}
    </section>
  );
}
export function Dashboard({
  path,
  me,
  refresh,
}: {
  path: string;
  me: Profile;
  refresh: () => Promise<void>;
}) {
  const action = useAction();
  const [notice, setNotice] = useState("");
  const apps = me.applications;
  const active = apps.filter((a) => !a.closed);
  const current = apps.find((a) => path === "/applications/" + a.id);
  const updates = apps
    .flatMap((a) =>
      [{ name: "Application submitted", date: a.submitted }, ...a.steps]
        .filter((s) => s.date)
        .map((s) => ({ job: a.job, name: s.name, date: s.date! })),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);
  function save(path: string, data: FormData, text: string) {
    setNotice("");
    action.run(async () => {
      await post(path, data);
      await refresh();
      setNotice(text);
    });
  }
  if (path in previews && (path !== "/dvibe" || me.dvibe)) return <Preview path={path} />;
  if (path === "/dashboard")
    return (
      <div className="wrap compact">
        <div className="sky welcome">
          <div className="kicker">Overview</div>
          <h1>Welcome, {me.name.split(" ")[0]}.</h1>
          <p>
            {active.length
              ? active.length + " active application" + (active.length > 1 ? "s" : "")
              : "Ready to find your next role?"}
          </p>
          <Link className="btn white" to="/jobs">
            Explore jobs <Icon name="arrow" />
          </Link>
        </div>
        {!me.mobile && (
          <div className="hint">
            Add your phone number to speed up your next application.{" "}
            <Link className="link" to="/profile">
              Edit profile →
            </Link>
          </div>
        )}
        <div className="dashgrid">
          <Applications apps={apps.slice(0, 4)} overview />
          <section className="card">
            <h3>Recent updates</h3>
            {!updates.length && <p>Activity appears here when you apply.</p>}
            {updates.map((s, i) => (
              <div className="update" key={i}>
                <strong>{s.name}</strong>
                <small>
                  {s.job} · {date(s.date)}
                </small>
              </div>
            ))}
          </section>
        </div>
      </div>
    );
  if (path === "/applications")
    return (
      <div className="wrap compact">
        <h1>My applications</h1>
        <Applications apps={apps} />
      </div>
    );
  if (current)
    return (
      <div className="wrap compact">
        <Link className="muted" to="/applications">
          ← My applications
        </Link>
        <h1>{current.job}</h1>
        <div className="card">
          <div className="line">
            <h3>Application #{current.id}</h3>
            <span className={current.failed ? "tag red" : "tag"}>{current.stage}</span>
          </div>
          <Timeline a={current} />
        </div>
      </div>
    );
  return (
    <div className="wrap compact">
      {path === "/profile" ? (
        <>
          <h1>Personal information</h1>
          <form
            className="card formCard"
            onSubmit={(e) => save("profile", formData(e), "Profile saved.")}
          >
            <p>
              Changes apply to future applications. Your verified sign-in address stays the same.
            </p>
            <ContactFields me={me} />
            <Submit busy={action.busy}>Save changes</Submit>
          </form>
        </>
      ) : path === "/documents" ? (
        <>
          <h1>My documents</h1>
          <div className="card">
            <h3>Files shared with recruitment</h3>
            {me.documents.map((d) => (
              <a className="record" key={d.id} href={"/candidate-api/documents/" + d.id}>
                <Icon name="file" />
                {d.name}
                <small>#{d.application} ↓</small>
              </a>
            ))}
            {active.length ? (
              <form
                className="mt-6"
                key={me.documents.length}
                onSubmit={(e) => {
                  const data = formData(e);
                  save("documents/" + data.get("application"), data, "Document uploaded.");
                }}
              >
                <label>
                  Application
                  <select name="application">
                    {active.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.job} #{a.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Supporting document · PDF up to 5 MB
                  <input type="file" name="document" required accept=".pdf,application/pdf" />
                </label>
                <Submit busy={action.busy}>Upload document</Submit>
              </form>
            ) : (
              <p>Supporting files can be added to active applications.</p>
            )}
          </div>
        </>
      ) : path === "/settings" ? (
        <>
          <h1>Account settings</h1>
          <div className="card">
            <h3>{me.name}</h3>
            <p>{me.email} · Verified</p>
            <Link className="link" to="/forgot-password">
              Reset password →
            </Link>
          </div>
        </>
      ) : (
        <Link to="/dashboard">Return to overview</Link>
      )}
      {action.alert}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
