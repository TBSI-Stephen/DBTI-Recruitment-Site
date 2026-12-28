import { useEffect, useState, type ReactNode } from "react";
import { getJobs, getProfile, type Job, type Profile } from "./api";
import { Icon } from "./icons";
import { Link, Logo, current, message } from "./ui";
import { Careers, Opening } from "./jobs";
import { Auth } from "./auth";
import { Dashboard, Preview, Workspace } from "./dashboard";

function Public({ children, me }: { children: ReactNode; me: Profile | null }) {
  const [menu, setMenu] = useState(false);
  return (
    <>
      <header className="public">
        <div className="wrap">
          <Logo />
          <nav className={menu ? "expanded" : ""}>
            <Link to="/">Careers</Link>
            <Link to="/jobs">Explore jobs</Link>
            <Link to="/resources">Resources</Link>
          </nav>
          <div className="actions">
            {me ? (
              <Link className="btn" to="/dashboard">
                My dashboard
              </Link>
            ) : (
              <>
                <Link to="/login">Sign in</Link>
                <Link className="btn" to="/signup">
                  Sign up
                </Link>
              </>
            )}
          </div>
          <button
            aria-label="Menu"
            aria-expanded={menu}
            className="mobile"
            onClick={() => setMenu(!menu)}
          >
            <Icon name={menu ? "close" : "menu"} />
          </button>
        </div>
      </header>
      <main>{children}</main>
      <footer>
        <div className="wrap line">
          <Logo />
          <small>© {new Date().getFullYear()} TechIgnite Business Solutions Inc.</small>
          <Link to="/jobs">Explore jobs →</Link>
        </div>
      </footer>
    </>
  );
}
export default function App() {
  const [route, setRoute] = useState(location.href);
  const [me, setMe] = useState<Profile | null>();
  const [jobs, setJobs] = useState<Job[]>();
  const [accountError, setAccountError] = useState("");
  const [error, setError] = useState("");
  async function refresh() {
    try {
      setMe(await getProfile());
      setAccountError("");
    } catch (e) {
      setAccountError(message(e));
      setMe(null);
    }
  }
  async function retry() {
    setError("");
    try {
      setJobs(await getJobs());
    } catch (e) {
      setError(message(e));
    }
  }
  useEffect(() => {
    void refresh();
    void retry();
    const update = () => {
      setRoute(location.href);
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  const path = current();
  const match = path.match(/^\/jobs\/(\d+)(\/apply)?$/);
  const job = jobs?.find((j) => j.job_id === Number(match?.[1]));
  const account = ["/login", "/signup", "/forgot-password"].includes(path);
  let content: ReactNode;
  if (account && (path === "/forgot-password" || !me))
    return <Auth key={route} path={path} refresh={refresh} />;
  if (path === "/" || path === "/jobs")
    content = <Careers home={path === "/"} feed={{ me: me || null, jobs, error, retry }} />;
  else if (me === undefined) content = <p className="wrap compact">Loading your workspace…</p>;
  else if (match)
    content = job ? (
      <Opening job={job} apply={!!match[2]} me={me} refresh={refresh} />
    ) : (
      <div className="wrap compact">
        {error || (!jobs ? "Loading…" : "This opening is no longer available.")}{" "}
        <Link className="link" to="/jobs">
          See jobs
        </Link>
      </div>
    );
  else if (path === "/application-success") {
    const id = new URLSearchParams(location.search).get("id");
    content = (
      <section className="wrap compact success">
        <span className="tile">
          <Icon name="check" />
        </span>
        <h1>Application submitted</h1>
        <p>
          {id && /^\d+$/.test(id) && "Reference #" + id + ". "}
          {me
            ? "View your timeline to follow the hiring process."
            : "Create an account using the same verified email to see your application history."}
        </p>
        <Link className="btn" to={me ? "/applications" : "/signup"}>
          {me ? "View applications" : "Create an account"} <Icon name="arrow" />
        </Link>
        <Link className="link" to="/jobs">
          Explore more jobs
        </Link>
      </section>
    );
  } else if (path === "/resources" && !me) content = <Preview path={path} />;
  else if (me)
    content = <Dashboard path={account ? "/dashboard" : path} me={me} refresh={refresh} />;
  else return <Auth key={route} path="/login" refresh={refresh} />;
  const body = (
    <>
      {accountError && (
        <div role="alert">
          {accountError} <button onClick={refresh}>Retry</button>
        </div>
      )}
      {content}
    </>
  );
  return me && path !== "/" ? (
    <Workspace key={route} path={path} me={me} refresh={refresh}>
      {body}
    </Workspace>
  ) : (
    <Public key={route} me={me || null}>
      {body}
    </Public>
  );
}
