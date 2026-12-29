import { useState } from "react";
import { Icon } from "./icons";
import { Flight } from "./Flight";
import { groupDocuments, post, type Profile, type Job } from "./api";
import { Link, Submit, ContactFields, Notice, useAction, go, formData } from "./ui";

type Feed = { jobs?: Job[]; error: string; retry: () => void; me: Profile | null };
function Search({ initial, member = false }: { initial: string; member?: boolean }) {
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        const data = formData(e);
        const q = String(data.get("q")).trim();
        go(
          (member ? "/jobs" : "/") +
            (q ? "?q=" + encodeURIComponent(q) : "") +
            (member ? "" : "#openings"),
        );
      }}
    >
      <Icon name="search" />
      <input
        type="search"
        name="q"
        defaultValue={initial}
        aria-label="Search jobs"
        placeholder="Job title, team or location"
      />
      <button className="btn">Search jobs</button>
    </form>
  );
}
function JobMeta({ job }: { job: Job }) {
  return (
    <div className="meta">
      {job.department && (
        <span>
          <Icon name="briefcase" size={16} />
          {job.department}
        </span>
      )}
      {job.city && (
        <span>
          <Icon name="pin" size={16} />
          {job.city}
        </span>
      )}
    </div>
  );
}
function AppliedBadge({ me, job }: { me: Profile | null; job: Job }) {
  const application = me?.applications.find((a) => a.request === job.manpower_request_id);
  if (!application) return null;
  return application.failed ? (
    <span className="tag red">Not proceeding</span>
  ) : (
    <span className="tag">Applied</span>
  );
}
export function Careers({ feed }: { feed: Feed }) {
  const { jobs, error, retry, me } = feed;
  const q = new URLSearchParams(location.search).get("q") || "";
  const matches = jobs?.filter((j) =>
    [j.name, j.department, j.city].join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      {me ? (
        <div className="wrap listing">
          <h1>Job list</h1>
          <Search initial={q} member />
        </div>
      ) : (
        <section className="sky banner">
          <div className="wrap">
            <Flight />
            <div className="headline">
              <div className="kicker">Careers at TechIgnite</div>
              <h1>
                Find your
                <br />
                <em>next move.</em>
              </h1>
              <p>Explore open roles and apply directly. No account required.</p>
              <Search initial={q} />
            </div>
          </div>
        </section>
      )}
      <div className="wrap openings" id="openings">
        <div className="line">
          <h2>
            {q ? "Results for “" + q + "”" : "Open positions"}{" "}
            {matches && <span className="count">{matches.length}</span>}
          </h2>
          {q ? (
            <Link className="link" to={me ? "/jobs" : "/#openings"}>
              Clear search
            </Link>
          ) : null}
        </div>
        {error ? (
          <div role="alert">
            {error} <button onClick={retry}>Retry</button>
          </div>
        ) : !matches ? (
          <p>Loading opportunities…</p>
        ) : !matches.length ? (
          <p>
            {q
              ? "No roles match your search. Try a different keyword."
              : "There are no open roles right now. Please check again later."}
          </p>
        ) : (
          <div className="cards">
            {matches.map((j) => (
              <Link
                key={j.job_id}
                className={"job card tone" + (j.job_id % 3)}
                to={"/jobs/" + j.job_id}
              >
                <div className="line">
                  <span className="tile">
                    <Icon name="briefcase" size={23} />
                  </span>
                  <AppliedBadge me={me} job={j} />
                  <span className="external">
                    <Icon name="arrow" />
                  </span>
                </div>
                <h3>{j.name}</h3>
                <JobMeta job={j} />
                <span className="link">View role</span>
              </Link>
            ))}
          </div>
        )}
      </div>
      {!me && (
        <section className="wrap how">
          <div className="kicker">How it works</div>
          <h2>From browsing to applying</h2>
          <div className="cards">
            {[
              ["Choose a role", "Read the job description and check the requirements."],
              [
                "Apply directly",
                "Share your details, verify your email and submit your application.",
              ],
              [
                "Follow your progress",
                "Create an account with the same email to see your application history.",
              ],
            ].map(([title, body], i) => (
              <div key={title}>
                <b>0{i + 1}</b>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
function description(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  template.content.querySelectorAll("script,style").forEach((e) => e.remove());
  template.content.querySelectorAll("li").forEach((e) => e.prepend("• "));
  template.content.querySelectorAll("p,br,li,div,h1,h2,h3,h4").forEach((e) => e.after("\n"));
  return template.content.textContent?.replace(/\n{3,}/g, "\n\n").trim();
}
export function JobDescription({ html, role }: { html?: string; role?: string }) {
  return (
    <section className="card prose">
      <h2>Job description</h2>
      {role && <h3>{role}</h3>}
      <p>
        {html === undefined
          ? "The job description is unavailable."
          : description(html) || "The hiring team hasn’t posted a description yet."}
      </p>
    </section>
  );
}
export function Opening({
  job,
  me,
  refresh,
}: {
  job: Job;
  me: Profile | null;
  refresh: () => Promise<void>;
}) {
  const action = useAction();
  const cvs = groupDocuments(me?.documents.filter((doc) => doc.resume) || []).map(
    (group) => group[0],
  );
  const [resumeId, setResumeId] = useState("");
  const existing = me?.applications.find((a) => a.request === job.manpower_request_id);
  const path = "/jobs/" + job.job_id;
  return (
    <div className="wrap compact">
      <Link className="muted" to={me ? "/jobs" : "/#openings"}>
        ← All openings
      </Link>
      <div className="line roleHead">
        <div>
          <div className="kicker">Open position</div>
          <h1>{job.name}</h1>
          <JobMeta job={job} />
        </div>
        {existing && (
          <Link className="btn" to={"/applications/" + existing.id}>
            View application
          </Link>
        )}
      </div>
      <div className={existing ? "" : "openingGrid"}>
        <JobDescription html={job.description || ""} />
        {!existing && (
          <div id="application">
            <div className="hint">
              {me ? (
                "We filled in your saved details. You can edit them before submitting."
              ) : (
                <>
                  Applying as a guest?{" "}
                  <Link className="link" to={"/login?next=" + encodeURIComponent(path + "/apply")}>
                    Sign in to autofill
                  </Link>
                </>
              )}
            </div>
            <form
              className="card formCard"
              onSubmit={(e) => {
                const data = formData(e);
                action.run(async () => {
                  data.set("job_id", String(job.job_id));
                  data.set("manpower_request_id", String(job.manpower_request_id));
                  const { applicant_id } = await post("applications", data);
                  if (!applicant_id) throw Error("Submission could not be confirmed.");
                  go("/application-success");
                  await refresh();
                });
              }}
            >
              <h3>Personal information</h3>
              <ContactFields applying me={me} />
              <h3>Supporting documents</h3>
              {!!cvs.length && (
                <label>
                  Saved résumé
                  <select
                    name="resume_id"
                    value={resumeId}
                    onChange={(e) => setResumeId(e.target.value)}
                  >
                    <option value="">Upload another résumé</option>
                    {cvs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} · {me?.applications.find((a) => a.id === d.application)?.job}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!resumeId && (
                <label className="upload">
                  <Icon name="upload" />
                  Upload a résumé · PDF up to 5 MB (required)
                  <input
                    required
                    name="resume"
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => {
                      const input = e.currentTarget;
                      input.setCustomValidity(
                        (input.files?.[0]?.size || 0) > 5242880 ? "Choose a PDF up to 5 MB." : "",
                      );
                    }}
                  />
                </label>
              )}
              <label>
                Cover letter (optional)
                <textarea
                  name="description"
                  rows={5}
                  maxLength={5000}
                  placeholder="What would you like the hiring team to know?"
                />
              </label>
              <h3>Privacy & consent</h3>
              <Notice />
              <label className="choice">
                <input type="checkbox" name="consent" required value="yes" />I agree to the use of
                my information for this application.
              </label>
              <label className="choice">
                <input type="checkbox" name="future_consent" value="yes" />
                Consider me for future opportunities.
              </label>
              {action.alert}
              <div className="line">
                <Link className="muted" to={me ? "/jobs" : "/#openings"}>
                  Cancel
                </Link>
                <Submit busy={action.busy}>Submit application</Submit>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
