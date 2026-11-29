# OnboardPro

OnboardPro is a beginner-friendly client onboarding platform demo built with HTML, CSS, and vanilla JavaScript. It lets users manage client records and onboarding progress, review KYC and document statuses, calculate illustrative risk assessments, view policy recommendations, and export reports from one browser-based workspace.

**GitHub repository:** [https://github.com/subaramd24cs/OnboardPro](https://github.com/subaramd24cs/OnboardPro)

> **Demo scope:** This is a frontend-only learning application. It saves demo accounts, sessions, and client data in the browser's Local Storage. It has no backend or database and is not suitable for real client information, compliance decisions, or production use.

## Project objective

The objective is to demonstrate how a simple digital onboarding workflow can be organized across client records, verification steps, document statuses, risk review, and reporting. The project is also designed to be easy to run, inspect, and explain during an internship review.

## Technologies

- HTML5 for page structure and accessible forms
- CSS3 for layout, visual styling, and responsive behavior
- Vanilla JavaScript for page interactions, validation, and workflow logic
- Browser Local Storage for demo data persistence
- CSV generation in the browser for report export

No framework, package installation, backend, or external database is required.

## Modules and features

- **Authentication:** Demo registration, sign-in, role-specific navigation, and sign-out.
- **Dashboard:** Client, review, completion, and current high-risk totals.
- **Client management:** Add, edit, delete, search, and filter client records.
- **KYC review:** Track a client's KYC status.
- **Document tracking:** Review required document statuses. The demo tracks status only; it does not upload or store document files.
- **Risk assessment:** Calculate a sample score from jurisdiction, client profile, KYC, and required-document statuses. Assessments are marked stale when their review inputs change.
- **Policy recommendations:** Show static demo guidance for the current risk band. This is not regulatory or legal advice.
- **Reports:** Summarize stored records and export them as CSV.
- **Responsive layout:** Adapt the pages for desktop, tablet, and narrow mobile screens.

The Administrator, Onboarding, and Compliance roles have different demo navigation and action controls. These are client-side UI behaviors only; they are not secure authorization.

## Project structure

```text
OnboardPro/
├── index.html
├── login.html
├── register.html
├── dashboard.html
├── clients.html
├── kyc.html
├── documents.html
├── risk-assessment.html
├── policies.html
├── reports.html
├── style.css
├── script.js
├── .github/
│   └── workflows/
│       └── deploy-pages.yml
├── screenshots/
│   ├── 01-project-overview.png
│   ├── 02-login.png
│   ├── 03-registration.png
│   ├── 04-dashboard.png
│   ├── 05-clients.png
│   ├── 06-kyc-review.png
│   ├── 07-documents.png
│   ├── 08-risk-assessment.png
│   ├── 09-policy-recommendations.png
│   └── 10-reports.png
├── PROJECT_REPORT.md
├── DEMO_VIDEO_SCRIPT.md
├── SUBMISSION_CHECKLIST.md
└── README.md
```

## Run locally

1. Download or clone the project and open its folder in VS Code.
2. Start a local static web server from the project folder. For example, if Python is installed:

   ```bash
   python -m http.server 8000
   ```

   Or use the VS Code Live Server extension.
3. Open `http://localhost:8000/index.html` in a browser.
4. Sign in with one of the demo accounts below, or create a demo account.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@onboardpro.demo` | `DemoAdmin123!` |
| Onboarding staff | `staff@onboardpro.demo` | `DemoStaff123!` |
| Compliance reviewer | `reviewer@onboardpro.demo` | `DemoReview123!` |

These are public demo credentials, not private or production accounts. The demo's records are stored per browser and per site origin; they do not sync between devices.

## Screenshots

The repository includes ten screenshots of the project and its main modules:

1. [Project overview](screenshots/01-project-overview.png)
2. [Login](screenshots/02-login.png)
3. [Registration](screenshots/03-registration.png)
4. [Dashboard](screenshots/04-dashboard.png)
5. [Client management](screenshots/05-clients.png)
6. [KYC review](screenshots/06-kyc-review.png)
7. [Document tracking](screenshots/07-documents.png)
8. [Risk assessment](screenshots/08-risk-assessment.png)
9. [Policy recommendations](screenshots/09-policy-recommendations.png)
10. [Reports and CSV export](screenshots/10-reports.png)

## Deployment

GitHub Pages has been selected, but deployment is **not complete**. The repository needs GitHub Pages enabled with **Settings → Pages → Build and deployment → Source: GitHub Actions**. After that setting is saved and the project is pushed to `main`, [the deployment workflow](.github/workflows/deploy-pages.yml) will publish the static site. Add a live URL here only after the deployment succeeds and the published pages have been checked.

## Limitations

- There is no backend, database, server-side authentication, or secure access control.
- Local Storage is editable by the user and may be cleared by the browser.
- Do not enter real, confidential, or personally identifiable client information.
- Document status is tracked, but document files are not uploaded or stored.
- Risk scores and policy suggestions are educational examples, not financial, legal, compliance, or security advice.
- CSV files are generated on the user's device; check their contents before sharing.

## Developer

- **Name:** [Your Name]
- **Course / internship:** [Your Course or Internship Program]
- **Contact:** [Your Email or Preferred Contact]

Replace these placeholders with your own details before submitting the project. Live deployment has not been completed.

## Internship preparation

- [Project report](PROJECT_REPORT.md)
- [3–5 minute demo video script](DEMO_VIDEO_SCRIPT.md)
- [Final submission checklist](SUBMISSION_CHECKLIST.md)
