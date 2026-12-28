export type Job = {
  job_id: number;
  manpower_request_id: number;
  name: string;
  department?: string;
  city?: string;
  description?: string;
};
export type Application = {
  id: number;
  job: string;
  request: number;
  submitted: string;
  stage: string;
  closed: boolean;
  failed: boolean;
  steps: { name: string; date: string | null; current: boolean; failed?: boolean }[];
};
export type Profile = {
  csrf: string;
  name: string;
  email: string;
  mobile: string;
  street: string;
  gender: string;
  online_profile: string;
  availability: string;
  salary_expected: number | "";
  dvibe: boolean;
  applications: Application[];
  documents: { id: number; name: string; application: number; resume: boolean }[];
};

async function request<T>(url: string, body?: FormData): Promise<T> {
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    body,
    cache: "no-store",
    redirect: "error",
  });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error(
      response.status === 403
        ? "Your recruitment session expired. Refresh and verify your email."
        : "Portal unavailable. Check your connection or sign in again.",
    );
  const data = await response.json();
  if (!response.ok) throw Error(data?.error || "Request failed. Refresh and try again.");
  return data;
}
export const getProfile = () => request<Profile | null>("/candidate-api/me");
export const getJobs = () => request<{ items: Job[] }>("/api/jobs").then((data) => data.items);
export async function post(path: string, form = new FormData()) {
  const { csrf } = await request<{ csrf: string }>("/candidate-api/session");
  form.set("csrf_token", csrf);
  return request<{ applicant_id?: number }>("/candidate-api/" + path, form);
}
