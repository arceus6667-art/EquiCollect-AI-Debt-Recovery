# EquiCollect — four-minute pitch and tough Q&A

Two speakers only. Target delivery: about 130 words per minute, with brief handovers. The four blocks are approximately one minute each; rehearse with a timer. Bracketed demo directions are not spoken.

## Speaker 1 — 0:00–1:00 | The problem and our idea

Good morning, judges. Imagine two borrowers who have missed an instalment. One simply forgot. The other has experienced a temporary loss of income. If we treat both with the same repeated collection calls, we waste effort on one and add pressure to the other.

That is the problem EquiCollect addresses.

We are Team Cosmos, and we are building an empathy-first recovery workspace for banks and NBFCs. Our idea is simple: understand the account before choosing the next action.

EquiCollect combines financial signals, explainable machine learning, and clear outreach boundaries. It helps a recovery manager decide which accounts may need a gentle reminder, which need assistance, and which require a human conversation.

Our goal is better recovery decisions that also respect the person behind the balance.

## Speaker 2 — 1:00–2:00 | The intelligence and demonstration

[Show the dashboard, then open one account.]

Here is how it works. The original trained XGBoost model estimates whether an overdue instalment will be cured within fifteen days. We combine that probability with interaction and hardship signals to route accounts into recovery personas.

The dashboard brings outstanding balances, account ageing, persona distribution, and individual predictions into one workspace.

Open an account, and exact TreeSHAP explanations show which features contribute to its prediction. These explain the model's output; they do not prove a borrower's intentions.

Our source notebook reports a grouped-validation ROC-AUC of approximately zero point eight one. We have also checked that our deployed scoring engine reproduces Python XGBoost predictions and native SHAP contributions.

This gives managers a transparent starting point, with human oversight built into the workflow.

## Speaker 1 — 2:00–3:00 | Empathy, safeguards and the borrower journey

[Show guardrails, then the borrower portal.]

Intelligence alone is not enough. The action also matters.

Before an outreach preview, the backend checks the contact window in Indian Standard Time, recorded consent, contact frequency, unresolved disputes, and whether human review is required. If a check fails, the account is placed on hold.

For someone facing hardship, the borrower-facing preview offers another path: explore an illustrative repayment schedule and request an assessment. The amounts reconcile to the outstanding balance, and the lender must approve any change.

Our hosted support chatbot adds a way to ask questions about the experience. It is separate from the repayment engine and cannot approve loan changes.

The current demonstration uses synthetic accounts. It does not send collection messages, process payments, or automatically restructure a loan.

## Speaker 2 — 3:00–4:00 | Business, validation and the close

Our initial market is small and mid-sized NBFCs looking for a focused, understandable recovery workspace. The proposed business model is a monthly subscription per active account.

The prototype already includes trained-model inference, account analytics, explainability, policy checks, and repayment-assessment previews. Private sign-in, database imports, and audit events are implemented and tested; a lender workspace still requires its own configuration.

The next step is a controlled lender pilot. We would measure recovery outcomes, contacts per resolved account, hardship-resolution time, complaints, and operating cost against a baseline.

The deck's thirty-five percent cost reduction and two-and-a-half-times faster hardship resolution are targets, not results we claim today.

We are seeking a pilot partner to test whether this approach improves both efficiency and borrower experience.

EquiCollect: better recovery begins with better understanding. Thank you.

## 20 tough questions, with suggested answers

### 1. Is your model actually predicting personas, or are you presenting rules as AI?
The trained classifier predicts `CURE_WITHIN_15_DAYS`. Personas are a separate rule-based layer using that probability, hardship reports, reminder engagement and dispute flags. We describe the system as hybrid, rather than claiming an independently trained persona classifier.

### 2. Why XGBoost instead of a simple scorecard or logistic regression?
The source notebook reports grouped-holdout ROC-AUC around 0.812 for tuned XGBoost versus 0.749 for logistic regression. It captures nonlinear tabular relationships while remaining deployable and explainable. A lender pilot must still compare it against that lender's existing scorecard and operating policy.

### 3. Where does the data come from, and have you validated it on Indian NBFC customers?
The model comes from the original research repository's historical application and instalment records. Interaction and hardship flags used for the demo were synthesized. The public app's 48 accounts are synthetic. We have not demonstrated performance on a live Indian NBFC portfolio; source provenance, rights and local applicability must be established before a pilot.

### 4. How do you know there is no leakage or overfitting?
The notebook uses an 80/20 customer-group split with zero borrower overlap and later grouped cross-validation. It also reports a separate chronological experiment sorted by a relative-date feature; that is not a substitute for a real calendar-based prospective holdout. Feature availability, tuning reuse and an untouched lender test set still require review.

### 5. Does high accuracy hide poor detection of accounts that will not cure?
Yes, accuracy alone would be misleading. At the default threshold, the grouped evaluation detects roughly 39% of non-cures, and the separate chronological experiment about 16%. We must tune thresholds against real operational costs and evaluate both classes, rather than treating a high cure-class recall as deployment readiness.

### 6. Does an 80% cure probability mean 80 out of 100 comparable accounts will repay?
Only if the model is well calibrated on that population. ROC-AUC measures ranking, not calibration. We have not claimed local calibration; reliability curves, Brier score and, if needed, recalibration belong in lender validation. The dashboard's weighted balance is illustrative, not a guaranteed recovery forecast.

### 7. If some borrowers repay anyway, how can you claim your system improves recovery?
We cannot infer incremental recovery from cure predictions. A controlled comparison of outreach policies is needed to separate self-cure from intervention effects. The pilot should measure incremental net recovery and unnecessary contacts, not simply count every repayment as an AI success.

### 8. Could the model discriminate using gender, age, family or housing information?
That is a real risk because the original feature set includes sensitive demographic information and potential proxies. Before live use, we need subgroup evaluation, feature ablation, suitability review and documented treatment policies. SHAP explanations do not establish fairness, and the current model is not presented as fairness-certified.

### 9. What does SHAP really prove? Are those bars causal explanations?
They are exact path-dependent TreeSHAP contributions in log-odds space, aggregated to original features. They explain this model's output relative to its baseline. They do not prove why a person missed a payment, prove causation, or provide certainty about repayment.

### 10. What happens when the model is wrong or labels someone high-risk?
A score is decision support, not a finding of intent. Disputes and human-review cases are held for a person, and no adverse loan or legal decision is automated. Operational thresholds, review capacity, overrides and observed error rates must be evaluated during a pilot.

### 11. Are you claiming complete RBI compliance?
No. We implement specific project policies: an 08:00–19:00 IST preview window, recorded consent, a frequency check, dispute holds and human-review routing. These are not a complete regulatory compliance system or certification. Actual lender operations need their own compliance review and documented controls.

### 12. What if the chatbot invents a repayment offer or gives incorrect advice?
The hosted support chatbot is separate from the financial backend and may produce incorrect answers. It has no approval authority. The backend accepts only defined schedule identifiers and records an assessment request; lender approval is still required. Chat answers must not be treated as binding financial terms.

### 13. Does adding a third-party chatbot expose borrower information?
The Noupe widget is mounted only in the public synthetic demo and has no account API integration. It is not mounted in the private workspace. Users' chat messages are processed by its external provider; personal, loan and payment details should not be entered. Production adoption requires a provider/data-handling review.

### 14. Are the micro-EMIs genuine lender offers? Who bears the interest cost?
They are illustrative interest-free 3-, 6- and 9-month schedules for assessment, not approved loan modifications. Rounding reconciles exactly to the outstanding amount. Fees, interest, affordability and any new agreement must be assessed and approved by the lender; the prototype does not silently waive them.

### 15. Can the contact-frequency guardrail fail if two agents act simultaneously?
The current app checks the recorded contact count and only generates previews. Real delivery would require atomic reservation of contact slots, IST daily resets, idempotency and provider delivery callbacks. Until those are integrated, we do not claim an end-to-end anti-spam delivery guarantee.

### 16. What genuinely works today, and what is still a demonstration?
Working features include original-model scoring, exact SHAP, search/filtering, analytics, policy checks, structured schedule requests, and tested private sign-in/import/audit code. The public deployment uses synthetic data. Real collection delivery, payments, lender approval integration, independent borrower authentication and billing are not connected.

### 17. Can this support a million accounts, or is “SaaS-level” just a UI claim?
We have not load-tested a million-account deployment. The present private dashboard reads up to 1,000 records, with imports of up to 100 per batch. Larger deployments need batch scoring, queues, pagination, capacity tests, monitoring and measured latency/cost before any scale guarantee.

### 18. Is your audit trail tamper-proof, and is the private workspace production-secure?
The backend has signed expiring HttpOnly sessions, login rate limits, input validation, transactional imports and TLS for remote Postgres. Events are append-only through the application, not cryptographically immutable against database administrators. Multi-tenant isolation, broader access roles, backups, retention and independent security assessment remain production work.

### 19. Why would an NBFC buy this instead of an established recovery platform? What is the price?
Our intended position is a focused workflow for smaller lenders, combining transparent scores, assistance-oriented routing and understandable controls. That differentiation must be tested against alternatives in a pilot. Monthly pricing per active account is proposed; no final tariff, paid customer traction or implemented billing is claimed.

### 20. What evidence supports 35% lower costs, 2.5× faster hardship resolution and the business case?
Those are pitch-deck targets, not measured outcomes. We would predefine a baseline or control group and track net recoveries, cost per resolved account, contact volume, resolution time and complaints. A successful pilot must show an efficiency improvement without worsening borrower outcomes.

## Evidence and presentation boundaries

- Product direction: uploaded `14445_A_Cosmos_PS01_EquiCollect.pptx`.
- Research evidence: `provenance/upstream-notebooks/05_customer_feature_engineering.ipynb`; its recorded outputs have not been independently recomputed from a lender's raw data here.
- Grouped holdout in the notebook: tuned XGBoost ROC-AUC `0.8122046864`, accuracy `0.8462147167`; logistic ROC-AUC `0.7486531456`.
- Grouped CV: mean ROC-AUC `0.8107`, standard deviation `0.0031`.
- Separate chronological experiment: ROC-AUC `0.7987452058`, accuracy `0.8988107932`; it uses a separately fitted clone and is not the deployed saved artifact's independent prospective test.
- Software parity checks establish fidelity to the saved model, not model accuracy, fairness, causality, calibration, or commercial effectiveness.
- Never present the synthetic demo or target business figures as live customer outcomes.
