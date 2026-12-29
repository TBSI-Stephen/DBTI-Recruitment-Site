import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { groupDocuments, post, type Profile, type Job, type Application } from "./api";
import { JobDescription } from "./jobs";
import {
  RetentionNotice,
  date,
  go,
  Link,
  Logo,
  Submit,
  ContactFields,
  formData,
  useAction,
} from "./ui";

const overviewLimit = 5;

const menus: [IconName, string, string, [string, string][]?][] = [
  ["home", "Overview", "/dashboard"],
  [
    "briefcase",
    "Jobs",
    "/jobs",
    [
      ["Job list", "/jobs"],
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
}: {
  path: string;
  me: Profile;
  children: ReactNode;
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
                  (url === "/jobs" && path === "/dashboard")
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
        <button className="mobile" aria-label="Menu" onClick={() => setMobile(true)}>
          <Icon name="menu" />
        </button>
        {action.alert}
        {children}
      </main>
    </div>
  );
}
function positionChanges(a: Application) {
  return (a.position_changes ?? []).map((change) => ({
    name: `Position changed from ${change.previous} to ${change.new}`,
    date: change.date,
    at: change.at,
  }));
}

function applicationEvents(a: Application) {
  const events = [
    ...a.steps.filter((s) => s.date || s.failed).reverse(),
    ...positionChanges(a).reverse(),
    { name: "Application submitted", date: a.submitted, at: a.submitted_at },
  ];
  return events.map(({ name, date, at }) => ({
    name,
    date,
    job: a.job,
    sortKey: at || date || "",
  }));
}

function updateTitle(name: string) {
  if (/^not (selected|proceeding)$/i.test(name)) return "Application not proceeding";
  if (name === "Closed") return "Application closed";
  if (name === "Submitted" || name === "Application submitted") return "Application submitted";
  if (name.startsWith("Position changed from ")) return name;
  if (name === "Job Offer") return "Application moved to the job offer stage";
  return `Application moved to ${name}`;
}

function lastUpdated(a: Application) {
  return applicationEvents(a).reduce(
    (latest, event) => (event.date && event.date > latest ? event.date : latest),
    a.submitted,
  );
}

const decisionMessage =
  "Thank you for taking the time to apply. We won’t be moving forward with your application for this role. We hope you’ll consider future openings.";

function Refresh({ refresh, label }: { refresh: () => Promise<void>; label: string }) {
  const action = useAction();
  return (
    <button
      type="button"
      className="refreshIcon"
      title={label}
      aria-label={label}
      aria-busy={action.busy}
      disabled={action.busy}
      onClick={() => action.run(refresh)}
    >
      <Icon name="refresh" size={17} />
    </button>
  );
}

function DetailGroup({ title, fields }: { title: string; fields: [string, string | null][] }) {
  return (
    <section>
      <h3>{title}</h3>
      <dl className="submission">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Submission({ a, me, jobs }: { a: Application; me: Profile; jobs?: Job[] }) {
  // Fall back as a whole so a blank on an application stays blank after profile edits.
  const info = a.submission ?? me;
  const opening = jobs?.find((j) => j.manpower_request_id === a.request);
  const role = a.submission?.job || opening?.name;
  const resumes = me.documents.filter((d) => d.application === a.id && d.resume);
  const salary =
    typeof info.salary_expected === "number"
      ? info.salary_expected.toLocaleString("en-PH", { style: "currency", currency: "PHP" })
      : "";
  return (
    <>
      <JobDescription
        html={a.submission?.job_description ?? opening?.description}
        role={role !== a.job ? role : undefined}
      />
      <section className="card applicationDetails">
        <div className="line">
          <h2>Application details</h2>
          <span className="tag">
            {!a.submission ? "Current profile" : a.original ? "As submitted" : "On file"}
          </span>
        </div>
        <DetailGroup
          title="Personal information"
          fields={[
            ["Full name", info.name],
            ["Mobile number", info.mobile],
            ["Email address", info.email],
            ["Residential address", info.street],
            ["Online profile (optional)", info.online_profile],
            [
              "Gender (optional)",
              info.gender === "male" ? "Male" : info.gender === "female" ? "Female" : "",
            ],
          ]}
        />
        <DetailGroup
          title="Employment preferences"
          fields={[
            ["Available start date", info.availability && date(info.availability)],
            ["Expected salary (₱)", salary],
          ]}
        />
        <section>
          <h3>Supporting documents</h3>
          <dl className="submission">
            <div>
              <dt>Saved résumé</dt>
              <dd>
                {resumes.length
                  ? resumes.map((d) => (
                      <a key={d.id} className="link" href={"/candidate-api/documents/" + d.id}>
                        <Icon name="file" />
                        {d.name}
                      </a>
                    ))
                  : "—"}
              </dd>
            </div>
          </dl>
        </section>
        <section>
          <h3>Cover letter</h3>
          <p className="whitespace-pre-wrap">
            {a.submission?.cover_letter?.trim()
              ? a.submission.cover_letter
              : a.original
                ? "No cover letter submitted."
                : "Cover letter unavailable."}
          </p>
        </section>
      </section>
    </>
  );
}

function Timeline({ a }: { a: Application }) {
  const decision = a.steps.find((s) => s.failed);
  const stages = [
    { name: "Application submitted", date: a.submitted, current: false },
    ...a.steps.filter((s) => !s.failed),
  ];
  return (
    <>
      {!!a.position_changes?.length && (
        <section>
          <h4>Position history</h4>
          {positionChanges(a).map((change, i) => (
            <p key={i}>
              {change.name}
              <small>{date(change.date)}</small>
            </p>
          ))}
          <h4>Recruitment stages</h4>
        </section>
      )}
      <ol className="timeline">
        {stages.map((s, i) => {
          const failed = a.failed && i === stages.length - 1;
          return (
            <li
              key={i}
              className={failed ? "failed" : s.current ? "now" : s.date ? "done" : ""}
              data-stage={failed ? "Not Proceeding" : s.name}
              aria-current={s.current ? "step" : undefined}
            >
              <span>
                {failed ? (
                  <Icon name="close" size={16} />
                ) : s.current ? (
                  "●"
                ) : s.date ? (
                  <Icon name="check" size={15} />
                ) : null}
              </span>
              <div>
                {s.name} {failed ? <b>Not Proceeding</b> : s.current && <b>Current</b>}
                {s.date && <small>{date(s.date)}</small>}
                {failed && decision?.date && decision.date !== s.date && (
                  <small>Decision on {date(decision.date)}</small>
                )}
                {failed && <p>{decisionMessage}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
function Applications({
  apps,
  overview = false,
  refresh,
}: {
  apps: Application[];
  overview?: boolean;
  refresh: () => Promise<void>;
}) {
  return (
    <section className="card">
      <div className="line">
        {overview ? <h3>My applications</h3> : <h1>My applications</h1>}
        <div className="actions">
          {overview && (
            <Link className="link" to="/applications">
              View all →
            </Link>
          )}
          <Refresh refresh={refresh} label="Refresh applications" />
        </div>
      </div>
      {!apps.length && (
        <>
          <p>You haven’t applied for a role yet.</p>
          <Link className="link" to="/jobs">
            Job list →
          </Link>
        </>
      )}
      {apps.map((a) => (
        <Link className="record" key={a.id} to={"/applications/" + a.id}>
          <div>
            <strong>{a.job}</strong>
            <small>
              Applied {date(a.submitted)} · Last updated {date(lastUpdated(a))}
            </small>
          </div>
          <span className="tag" data-stage={a.failed ? "Not Proceeding" : a.stage}>
            {a.failed ? "Not Proceeding" : a.stage}
          </span>
          <Icon name="chevron" size={16} />
        </Link>
      ))}
    </section>
  );
}
export function Dashboard({
  jobs,
  path,
  me,
  refresh,
}: {
  jobs?: Job[];
  path: string;
  me: Profile;
  refresh: () => Promise<void>;
}) {
  const action = useAction();
  const [notice, setNotice] = useState("");
  const apps = [...me.applications].sort((a, b) => Number(a.failed) - Number(b.failed));
  const active = apps.filter((a) => !a.closed);
  const current = apps.find((a) => path === "/applications/" + a.id);
  const updates = me.applications
    .flatMap(applicationEvents)
    .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
    .slice(0, overviewLimit);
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
            Job list <Icon name="arrow" />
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
          <Applications apps={apps.slice(0, overviewLimit)} overview refresh={refresh} />
          <section className="card">
            <div className="line">
              <h3>Recent updates</h3>
              <Refresh refresh={refresh} label="Refresh recent updates" />
            </div>
            {!updates.length && <p>Activity appears here when you apply.</p>}
            {updates.map((s, i) => (
              <div className="update" key={i}>
                <strong data-stage={s.name}>{updateTitle(s.name)}</strong>
                <small>
                  {s.job}
                  {s.date && " · " + date(s.date)}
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
        <Applications apps={apps} refresh={refresh} />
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
            <h3>Application timeline</h3>
            {!current.failed && (
              <span className="tag" data-stage={current.stage}>
                {current.stage}
              </span>
            )}
          </div>
          <Timeline a={current} />
        </div>
        <Submission a={current} me={me} jobs={jobs} />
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
            <h3>Résumés uploaded</h3>
            {!me.documents.length && <p>You haven’t uploaded any documents yet.</p>}
            {groupDocuments(me.documents).map((group) => {
              const file = group[0];
              const roles = new Set(
                group.map((d) => apps.find((a) => a.id === d.application)?.job).filter(Boolean),
              );
              return (
                <a className="record" key={file.id} href={"/candidate-api/documents/" + file.id}>
                  <Icon name="file" />
                  <div>
                    <strong>{file.name}</strong>
                    <small>{Array.from(roles).join(" · ")}</small>
                  </div>
                  {group.length > 1 && <small>{group.length} copies</small>}
                  <span aria-hidden="true">↓</span>
                </a>
              );
            })}
          </div>
        </>
      ) : path === "/settings" ? (
        <>
          <h1>Account settings</h1>
          <div className="card">
            <h3>{me.name}</h3>
            <p>{me.email} · Verified</p>
            <RetentionNotice />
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
