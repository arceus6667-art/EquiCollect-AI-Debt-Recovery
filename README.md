<div align="center">

<img src="docs/hero.svg" width="100%" alt="EquiCollect — Recovery, reimagined."/>

<br/>

[![Build & model verification](https://github.com/arceus6667-art/EquiCollect-AI-Debt-Recovery/actions/workflows/prepare.yml/badge.svg)](https://github.com/arceus6667-art/EquiCollect-AI-Debt-Recovery/actions/workflows/prepare.yml)
![React](https://img.shields.io/badge/React_19-173f32?style=flat-square&logo=react&logoColor=c4e5a8)
![TypeScript](https://img.shields.io/badge/TypeScript-173f32?style=flat-square&logo=typescript&logoColor=c4e5a8)
![XGBoost](https://img.shields.io/badge/Original_XGBoost_Model-173f32?style=flat-square)
![Vercel](https://img.shields.io/badge/Vercel-173f32?style=flat-square&logo=vercel&logoColor=c4e5a8)

### Better decisions. Thoughtful outreach. People at the centre.

An empathy-first recovery workspace for banks and NBFCs.<br/>
Built around the original trained EquiCollect model — with transparent explanations and human oversight.

[**Explore the application ↗**](https://equicollect-ai-debt-recovery.vercel.app) &nbsp; · &nbsp; [**Model provenance**](#the-model-behind-the-workspace) &nbsp; · &nbsp; [**Run locally**](#run-locally)

<br/>

<img src="docs/recovery-flow.gif" width="100%" alt="Animated EquiCollect intelligence flow: understand, predict, explain, respect."/>

</div>

---

## Recovery can be more considerate.

Blanket calling wastes effort on accounts likely to self-cure. Temporary hardship needs flexibility. Decisions that affect people need context and oversight.

EquiCollect connects account intelligence, original XGBoost predictions, exact TreeSHAP explanations and server-side policy checks in one calm, professional interface. The product direction follows the uploaded **14445_A Cosmos — EquiCollect / PS01 Fintech** deck.

<div align="center">
<img src="docs/dashboard.png" width="100%" alt="Actual EquiCollect overview showing portfolio metrics, aging distribution, recovery personas and account table."/>
</div>

## One workspace. Two perspectives.

| For recovery managers | For borrowers |
| --- | --- |
| Portfolio overview calculated from loaded records | A calmer view of balance and repayment options |
| Search, persona filters and account pagination | Illustrative 3-, 6- and 9-month schedules |
| Original 15-day cure probability | Rounding reconciled exactly to outstanding paise |
| Exact path-dependent TreeSHAP by financial feature | Guided answers restricted to approved information |
| Five server-side outreach policy checks | Assessment requests with clear approval boundaries |
| CSV export and private JSON account imports | No automatic changes to loan terms |
| Private Postgres event history | No real payment collection |

<details>
<summary><b>See the explanation and borrower experiences</b></summary>
<br/>
<img src="docs/explanation.png" width="100%" alt="Actual account explanation with TreeSHAP contributions and policy checks."/>
<br/><br/>
<img src="docs/borrower.png" width="100%" alt="Actual borrower portal with schedule assessment and guided repayment answers."/>
</details>

## The model behind the workspace

The original artifacts are retained, without retraining or substituting a scoring formula.

| Artifact | Purpose |
| --- | --- |
| `models/equicollect_xgboost.pkl` | Original trained XGBoost classifier |
| `models/equicollect_preprocessor.pkl` | Original imputation, scaling and one-hot encoding pipeline |
| `models/runtime/booster.json` | Portable model, respecting the classifier's best iteration |
| `models/runtime/preprocessor.json` | Exported fitted preprocessing parameters and feature ordering |
| `models/runtime/parity.json` | Python predictions and native SHAP reference fixtures |
| `models/runtime/manifest.json` | SHA-256 digests, sizes and source revision |
| `provenance/upstream-notebooks/` | Preserved source feature-engineering notebook |

**Source:** [AaliyanShaikh/EquiCollect](https://github.com/AaliyanShaikh/EquiCollect), pinned at `9b760d5a4bb1d47ddd4557a7d173a38a05969294`.

**Target:** `CURE_WITHIN_15_DAYS`. This is an instalment cure probability, not a direct measure of willingness, borrower character or credit eligibility.

The backend reproduces the fitted preprocessing and numerical tree traversal in JavaScript. It uses the model's original learned splits and leaf values. A path-dependent TreeSHAP implementation computes exact margin contributions and is compared with native XGBoost `pred_contribs` fixtures. Contributions are displayed in **log-odds**, aggregated by original feature; they are not causal effects.

Persona routing adds explicit hardship, reminder engagement, dispute and human-review rules. It follows the source notebook's approach while putting active disputes into human review.

The public demo contains **48 deterministic synthetic accounts**. Unspecified demo features use the training baselines; predictions on those records are illustrations, not validation of real-world recovery performance. The upstream model includes sensitive demographic features. Assess fairness, lawful purpose, calibration and suitability before using real account data.

## Architecture

```mermaid
flowchart TD
    UI["React + TypeScript workspace"] --> API["Vercel Node.js API"]
    API --> MODEL["Saved preprocessing + XGBoost"]
    MODEL --> EXPLAIN["Exact TreeSHAP"]
    API --> POLICY["IST policy checks"]
    API --> AUTH["Private workspace session"]
    AUTH --> DB["Postgres accounts + event history"]
    POLICY --> PREVIEW["Outreach preview or hold"]
```

| Layer | Implementation |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Lucide, responsive CSS, accessible native dialogs |
| Backend | Vercel serverless Node.js API, validated inputs and same-origin mutation checks |
| Model | Original XGBoost artifacts; portable scoring and exact path-dependent TreeSHAP |
| Private storage | Postgres with transactional imports and append-only application event writes |
| Sign-in | Administrator credentials, rate-limited login, signed expiring HttpOnly session cookie |
| QA | Python/JavaScript prediction and SHAP parity; API and Playwright browser checks |
| Deployment | Vercel production deployment; original models remain in the GitHub repository |

## Guardrails with visible reasons

Every outreach preview checks:

1. **Contact hours:** 08:00 inclusive to 19:00 exclusive, in Asia/Kolkata.
2. **Consent:** recorded channel consent is required.
3. **Frequency:** the recorded daily contact count must be below two.
4. **Disputes:** unresolved disputes pause recovery outreach.
5. **Oversight:** human-review personas cannot proceed automatically.

These are project-defined policy controls inspired by the deck. They are not a certification of RBI compliance. The daily contact count is an imported/current record field; an integrated provider must atomically update and reset it before real delivery is enabled.

**Current product boundary:** outreach is preview-only; no call, SMS, WhatsApp, payment gateway or automatic loan restructuring is connected. Repayment requests always require lender assessment. The borrower view is an administrator/demo preview, not an independently authenticated customer portal.

## Run locally

Use **Node.js 22+**, Git and npm. The committed portable bundle allows the app to run without Python.

```bash
git clone https://github.com/arceus6667-art/EquiCollect-AI-Debt-Recovery.git
cd EquiCollect-AI-Debt-Recovery
npm ci
npm test
npm run build
node scripts/serve.mjs
```

Open `http://127.0.0.1:4173` for the full frontend and API preview.

For Vite hot reload, run the preview API server alongside `npm run dev`; `vite.config.ts` proxies `/api` to port 4173. Rebuild the preview assets when needed. The server in `scripts/serve.mjs` is intended for local testing; use Vercel for hosted deployment.

### Private workspace

The default deployment intentionally opens the synthetic demo. To activate your own **single-administrator workspace**:

1. Create a private Postgres database with TLS enabled.
2. Apply `migrations/001_workspace.sql`.
3. Configure these environment variables in Vercel and redeploy:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Private TLS Postgres connection string |
| `SESSION_SECRET` | At least 32 cryptographically random characters |
| `ADMIN_EMAIL` | Your administrator sign-in email |
| `ADMIN_PASSWORD` | A unique strong administrator password |

All four values must be present to enable private mode. Use Vercel's secret environment settings; never commit credentials. An incomplete configuration remains in synthetic demo mode.

4. Sign in and download the account JSON template from **Settings**.
5. Supply every model feature key; use `null` for genuinely unknown values.
6. Import batches of **1–100** records. The API validates the entire batch and imports it transactionally.
7. View saved import, outreach-preview and plan-assessment events in **Audit log**.

This release supports one administrator and one isolated deployment. Organization membership, multiple tenants, borrower identity verification, recovery workflows, backups, legal review and operational monitoring are additional work before a regulated production rollout.

### API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Model availability and source revision |
| GET | `/api/session` | Workspace mode and sign-in state |
| POST | `/api/login`, `/api/logout` | Private administrator session |
| GET | `/api/dashboard` | Account intelligence and computed metrics |
| GET | `/api/schema` | Exact trained feature schema |
| POST | `/api/import` | Private transactional account import |
| GET | `/api/accounts/:id/explain` | Exact aggregated TreeSHAP contributions |
| GET | `/api/accounts/:id/policy` | Current outreach policy decision |
| POST | `/api/accounts/:id/action` | Policy-gated message preview |
| GET | `/api/accounts/:id/plans` | Illustrative assessment schedules |
| POST | `/api/accounts/:id/plan-request` | Preview or saved assessment request |
| GET | `/api/audit` | Private workspace event history |

## Verification you can inspect

The repository workflow:

- Downloads the original artifacts at the pinned source revision and verifies their Git blob hashes.
- Exports the fitted preprocessing and the early-stopping-aware tree ensemble.
- Compares JavaScript predictions with Python XGBoost on 30 complete and missing-value records.
- Compares exact TreeSHAP values with native XGBoost contributions and checks margin reconstruction.
- Tests IST boundaries, every policy hold and repayment rounding.
- Runs private sign-in, tampered-session rejection, login rate limits, import rollback and persistent audit checks against a fresh Postgres service.
- Runs the TypeScript check and production build.
- Tests account search, explanations, borrower requests, guided answers, API isolation and mobile layout in Chromium.
- Captures the actual screenshots shown in this README.
- Preserves the original models, portable bundle, screenshots, animation and npm lockfile in Git.

[Inspect the latest checks →](https://github.com/arceus6667-art/EquiCollect-AI-Debt-Recovery/actions)

## From the Cosmos pitch deck

| Deck theme | Product response |
| --- | --- |
| Avoid blanket calling | Persona-led account context and policy-gated previews |
| Explainable recovery intelligence | Real model scoring and exact TreeSHAP |
| Temporary hardship | Guided repayment assessment options |
| Privacy and trust | Synthetic public mode; authenticated private storage |
| Banks and NBFCs | A focused portfolio workspace with import and export |
| B2B SaaS direction | One private workspace per deployment in this release |

The deck's **35% lower call-centre cost**, **2.5× faster hardship resolution**, and **100% contact-window adherence** are **project targets, not measured outcomes**. Its monthly fee per active account and optional 1% success fee are proposed business-model ideas; billing is not implemented.

## Contributors

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/AaliyanShaikh"><img src="https://github.com/AaliyanShaikh.png?size=96" width="80" height="80" alt="AaliyanShaikh"/></a><br/>
      <a href="https://github.com/AaliyanShaikh"><b>@AaliyanShaikh</b></a>
    </td>
    <td align="center">
      <a href="https://github.com/AyanShaikh-1"><img src="https://github.com/AyanShaikh-1.png?size=96" width="80" height="80" alt="AyanShaikh-1"/></a><br/>
      <a href="https://github.com/AyanShaikh-1"><b>@AyanShaikh-1</b></a>
    </td>
    <td align="center">
      <a href="https://github.com/Era037"><img src="https://github.com/Era037.png?size=96" width="80" height="80" alt="Era037"/></a><br/>
      <a href="https://github.com/Era037"><b>@Era037</b></a>
    </td>
  </tr>
</table>

## Team & attribution

**Team Cosmos · 14445_A · PS01 Fintech · India**

| Member | Deck role |
| --- | --- |
| Yug Gaglani | Team leader |
| Parth Angare | Team member |
| Aliyan Shaikh | Team member |
| Ayan Shaikh | Team member |

Original trained model and research: [AaliyanShaikh/EquiCollect](https://github.com/AaliyanShaikh/EquiCollect). Upstream ownership and dataset terms remain with their respective owners. No new license is asserted over the upstream artifacts.

---

<div align="center">
<b>EquiCollect</b><br/>
<sub>A little empathy. A better outcome.</sub>
</div>

## Hosted support chatbot

The public synthetic demo includes the user-provided Noupe support widget. It is loaded once from `https://www.noupe.com/embed/01a2b65298607000849d98933fa67c79e18a.js`. Its provider scripts and frame are allowed through narrowly scoped CSP sources. The widget is not mounted in the authenticated private workspace, receives no account API integration, and cannot approve or change repayment plans. Chat messages are handled by the external provider; do not enter personal, loan or payment details into support chat. The portal's approved schedule flow remains a separate backend feature.

Presentation materials: [four-minute two-speaker pitch and 20 tough Q&A questions](docs/PITCH_AND_QA.md).
