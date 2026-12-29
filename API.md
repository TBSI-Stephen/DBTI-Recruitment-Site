# Applicant portal API reference

The applicant portal calls one Odoo backend through two URL prefixes. `/api/` serves the public job listing, and `/candidate-api/` handles candidate sessions, accounts, applications, profiles, and documents. This reference describes the contract observed in the React client. Odoo-side validation, session cookie settings, and exact status codes require verification against the backend.

## Connection and deployment

- All API URLs are relative to the browser origin and start at the domain root.
- For local development, set `ODOO_ORIGIN=https://your-odoo-host.example` in Vite's `.env` and run `npm run dev`. The development server defaults to port `8443` and proxies both prefixes to that origin without rewriting the paths.
- In production, route both prefixes on the frontend's domain to Odoo. Preserve request paths, session cookies, and multipart request bodies through the proxy. The GitHub Pages workflow publishes static files only, so the portal needs a serving setup that also routes these API paths. Vite's `/DBTI-Recruitment-Site/` asset base in GitHub Actions leaves the API URLs at the domain root.

## Sessions and responses

The browser uses Fetch's default same-origin credentials behavior. Before **every POST**, the client requests `GET /candidate-api/session`, reads the `csrf` string, and sends it in the `csrf_token` field of a `multipart/form-data` body. This applies to sign-in and guest actions as well. Let the browser set the multipart boundary when using `FormData`.

Fetch calls require an `application/json` response, including successful POSTs whose response fields the UI ignores. The client bypasses the browser cache and rejects redirects. On a non-success JSON response, it displays the `error` field when present or uses a fallback message. A non-JSON HTTP 403 is shown as an expired session. Document links are browser navigations and follow the browser's regular response handling.

## Read endpoints

Signed-in applicants reach Account settings under Profile in the sidebar. On screens up to 900 px wide, the Menu button opens the sidebar.

| Method and path | Response the portal expects | Usage |
| --- | --- | --- |
| `GET /api/jobs` | `{ "items": Job[] }` | Loads the public listing on startup. Guest Careers and the signed-in Jobs → Job list search the same openings locally. Job list and My applications keep the dashboard sidebar. The role description and application form share a page. Signed-in applicants see Applied or Not proceeding based on the matching manpower request. |
| `GET /candidate-api/me` | `Profile` or JSON `null` | Loads account state on startup and refreshes it after account, profile or application changes. The refresh icons on My applications and Recent updates reload this same response. The client treats `null` as signed out. |
| `GET /candidate-api/session` | `{ "csrf": string }` | Supplies the token for the next POST. |
| `GET /candidate-api/documents/{document_id}` | A file response usable through a browser link | Opens a document using the ID from the candidate's profile. |

## Write endpoints

All rows below use POST and include `csrf_token` in addition to the fields shown. Application submission requires a JSON response with a nonzero numeric `applicant_id`. Other successful writes require JSON with no specific fields consumed by the portal.

| Path | Form fields sent by the portal |
| --- | --- |
| `/candidate-api/code` | `email`, `purpose` (`apply` or `register`). Sends an email verification code. |
| `/candidate-api/forgot-password` | `email`, `purpose=reset`. Sends a password reset code. |
| `/candidate-api/login` | `email`, `password`. |
| `/candidate-api/register` | `name`, `email`, `password`, `confirm`, `code`, `consent=yes`. |
| `/candidate-api/reset-password` | `email`, `password`, `confirm`, `code`. |
| `/candidate-api/logout` | Only the CSRF field. |
| `/candidate-api/profile` | The contact and preference fields below. The profile form submits the existing email as a read-only field. |
| `/candidate-api/applications` | `job_id` and `manpower_request_id` from the job record, the contact and preference fields below, `consent=yes`, optional cover letter in `description`, and the conditional fields below. |

### Contact and application fields

- Both forms require `name`, `mobile` (digits only), and `email` in the browser. Optional fields are `street`, `online_profile` (HTTP or HTTPS URL), `gender` (empty, `male`, or `female`), `availability` (a date), and `salary_expected` (an amount in PHP).
- The application form requires `code` for guests and for signed-in candidates who apply with a different email address. The code request uses `purpose=apply`.
- The application form accepts a required PDF résumé in `resume` and checks a maximum size of 5,242,880 bytes. If saved résumés are available, the candidate can select one by `resume_id`. Selecting a saved résumé hides the file input. Upload another résumé shows the required file input.
- The form sends `future_consent=yes` when checked. Applying leaves existing profile details unchanged. Edit reusable details through `POST /candidate-api/profile`.

## Response models

| Model | Fields used or declared by the client |
| --- | --- |
| `Job` | Numeric `job_id` and `manpower_request_id`, string `name`, and optional strings `department`, `city`, `description`. |
| `Profile` | Strings `csrf`, `name`, `email`, `mobile`, `street`, `gender`, `online_profile`, `availability`. `salary_expected` is a number or the empty string. `dvibe` is a boolean. `applications` and `documents` are arrays. The client fetches a fresh session token before writes. |
| `Application` | Numeric `id` and `request`, strings `job`, `submitted`, `submitted_at`, `stage`, booleans `closed`, `failed` and `original`, a `submission` object and arrays `position_changes` and `steps`. Each step has a string `name`, a string or null `date`, an optional UTC timestamp `at`, a boolean `current`, and an optional boolean `failed`. |
| Document | Numeric `id`, `application` and `group`, string `name`, and boolean `resume`. |

The API lists applications newest first. The dashboard shows up to five applications. View all opens the full list. Stage labels use consistent colors on application badges, timeline markers and recent updates. My applications keeps this order within each group and places failed applications last. Last updated is the latest date among submission, position changes, visible stages and the decision. The timeline merges the failure marker into the last visible stage (or submission), with an × and a Not selected tag. Only the timeline displays the explanatory message.

Recent updates takes up to five events newest first using UTC timestamps (`submitted_at` and `at`) where available. Date-only events sort behind timed events on the same day. Exact ties preserve input order across applications. Undated decisions follow all dated events. Undated upcoming stages are excluded.

The timeline is followed by the job description and application details. `submission` contains `job`, `job_description`, `name`, `mobile`, `email`, `street`, `online_profile`, `gender`, `availability`, `salary_expected`, `future_consent` and an optional `cover_letter`. With `original=true` the other values come from the submitted form and opening snapshot. With `original=false` the available values come from the current applicant and role records, excluding free-form HR notes. The UI shows personal information, employment preferences and saved résumés. Blank values display as an em dash.

The source label is **As submitted** for a snapshot or **On file** for the application record. If the response omits `submission`, **Current profile** identifies the signed-in profile as the source for all eight personal and employment fields. The portal never fills individual blank application fields from the profile. It uses the public opening description matched by manpower request when no application description is available. Saved résumé links always require `resume=true` and the displayed application ID in the owned documents list.

Each application's `position_changes` contains `{ previous, new, date, at }` in chronological order. The names are tracked position labels and the date is the UTC tracking date (YYYY-MM-DD). The array is empty when no complete transition is available. The timeline shows the full position history and Recent updates includes changes among the five latest events. The client also accepts responses without this field.

My documents is download-only. The API groups owned files by Odoo attachment checksum and returns a representative document ID as `group`. Files without a checksum or group stay separate. The list shows one download per group and the linked roles. The saved résumé picker groups matching CVs too. A new PDF or an owned saved résumé is required for every portal application.

The portal reads `submission.cover_letter` from the current Cover Letter tab (`hr.applicant.description`) as plain text on every profile refresh. This applies to all owned applications regardless of snapshot availability. New snapshots omit the letter. Failed applications show **Not proceeding** in lists. Recent updates describes the event in its heading and uses **Application not proceeding** for a rejection.

## Retention

A daily Odoo job deletes guest and registered profiles after 30 continuous days without an active application. An active application has `active=true` and is outside the failure stage. A new or reopened active application clears the timer. Sign-in and editing contact details do not reset it. Deletion removes credentials and portal submission copies. Subsequent session reads return `null`. HR records and files remain in Odoo and cannot be recovered through re-registration.

The shared request code and response types live in [src/api.ts](src/api.ts). Form payloads come from [src/auth.tsx](src/auth.tsx), [src/ui.tsx](src/ui.tsx), [src/jobs.tsx](src/jobs.tsx), and [src/dashboard.tsx](src/dashboard.tsx). The development proxy is configured in [vite.config.ts](vite.config.ts).
