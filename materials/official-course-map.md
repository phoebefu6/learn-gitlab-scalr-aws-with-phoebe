# Official course map - learn-gitlab-scalr-aws-with-phoebe

"Platform as Code: GitLab, Scalr, AWS" · bucket deng · single-track 6 x 45 min · by Phoebe Fu.
Built 2026-12-01. Every fact below was read at source on 2026-12-01 unless marked otherwise; the verbatim
evidence, URL and tier for each numbered fact (S1.1 ... S15.5) is in `materials/source-notes.md`.
**Fast-moving products: re-verify the Scalr, GitLab and AWS docs before delivery.** Scalr pages showed
"updatedAt" stamps from 2025-08 to 2026-11-30.

Running case: **Constructed Ironbark Freight example** (the series' invented regional parcel carrier).
Account ids are AWS documentation ids only: dev 111122223333, prod 444455556666. Scalr account name
`ironbark`, environments `dev` and `prod`, workspaces `dev-lake`, `prod-lake`, `prod-reporting`, GitLab
group/project `ironbark/platform-infra` (plus `ironbark/policies`, `ironbark/data-app`). "Another Scalr
customer" in the bench is the invented `quokka-labs`. Scalr is a real vendor: only documented features
are described; no endorsement language; alternatives get one fair card (session 1).

The question across all six sessions: **for one merge request, who ran the plan, with whose credentials,
which policy could stop it, and who said yes?**

## Session plan and coverage

| # | File | Title (h1) | Difficulty | Owns |
|---|---|---|---|---|
| 1 | 01-the-deploy-path-end-to-end.html | The deploy path, end to end | green | why remote runs (shared state + locking, credentials off laptops/CI, one audit trail); the path MR -> Scalr run -> plan -> policy check -> approval -> apply -> AWS; alternatives card |
| 2 | 02-accounts-environments-workspaces.html | Scalr's shape: account, environments, workspaces | yellow | S1.1-1.10, S2.1-2.6, S3.1-3.3, S4.1-4.2; build-along: lay out Ironbark dev/prod |
| 3 | 03-wiring-gitlab-to-scalr.html | Wiring GitLab to Scalr | yellow | S5.1-5.11, S6.1-6.3; VCS-driven vs CLI-driven, contested; build-along: 3 Ironbark repos |
| 4 | 04-oidc-replaces-stored-keys.html | OIDC replaces stored keys | orange | S3.4-3.11, S11.1, S12.1-12.4; build-along: trust policy for prod-lake only |
| 5 | 05-policy-checks-stop-a-bad-plan.html | Policy checks stop a bad plan | orange | S7.1-7.9, S13, S14; build-along: 3 Rego rules, predict verdicts |
| 6 | 06-approvals-drift-and-the-policy-gate-bench.html | Approvals, drift and the policy gate bench | red | S6.4-6.5, S8.1-8.3, S9.1-9.5, S10; the bench |

Session 6 is the bench page. In-page widgets (all from `assets/pac-live.js`): s1 `data-mode="place"`,
s2 `vars`, s4 `sub`, s5 `predict`, s6 `full`. Session 3 has no widget (decision table + config boxes).

## Verified facts by session (short form; evidence in source-notes.md)

### Session 1
- Scalr stage order (S6.1): Pre-Init, Init, Pre-Plan, Plan, Post-Plan, OPA Approval, Apply Approval,
  Pre-Apply, Apply, Post Apply; Init, Plan, Apply required. "No matter what the entry point for a run is, they will follow this workflow".
- Default state: Scalr-managed bucket, all previous state versions kept (S1.6); guaranteed locking with the Scalr backend (S1.8).
- Provider configurations inject credentials into runs (S3.1); AWS supports OIDC (S3.4).
- MR -> dry run; merge -> apply (S5.5, S5.6). Feedback to GitLab is an MR comment incl. cost and OPA results (S5.3).
- Alternatives, one line each (S15.1-15.4): HCP Terraform, Spacelift (now "Spacelift Deploy"), env zero (formerly env0), Atlantis (self-hosted, PR automation).
- Seam: generic plan-on-PR and "where Terraform runs" belong to learn-terraform s6; recap in one line + link.

### Session 2
- Account scope (admin), environments (isolated groups of workspaces, teams, policies, variables; explicit access), workspaces (runs execute, state stored, one state file each) (S1.1-1.4).
- Objects assigned to an environment are inherited by its workspaces and cannot be removed by end users (S1.3).
- OPA policy groups created at admin scope, assigned to environments (S1.5).
- State: Scalr-managed bucket (GCP, US Central) by default; storage profiles for your own AWS/Azure/GCP bucket; rollback; `state-versions:read` (S1.6-1.9).
- Variables: Terraform vs shell; scopes Account, Environment, Variable sets, Workspace, Run; narrower overrides broader unless broader is `final`; `.tfvars` beats UI unless final; `sensitive` masked and irreversible; variable-set conflict: first created wins (S2.1-2.6).
- Provider configurations: stored at account scope, shared to environments/workspaces, default per environment, do not add an empty provider block (S3.1-3.3).
- IaC platform per workspace: Terraform up to 1.5.7, beyond that OpenTofu; version from `required_version` in the root module (S4.1-4.2). Link learn-terraform s6 part 3 for the licence split.

### Session 3
- GitLab VCS provider: account scope Integrations; GitLab or GitLab Enterprise; OAuth application, scopes api, read_repository, profile (Confidential); authenticating user needs at least maintainer (S5.1). Self-managed: allow webhook requests to local network (S5.2).
- Workspace VCS settings: working directory; trigger strategy (Any Changes, Trigger Patterns, Directories with trigger prefixes); patterns combine with working directory but not trigger prefixes (S5.4).
- MR -> dry run (plan-only) when the working directory or trigger pattern is affected; merge -> apply, result posted back (S5.5-5.6). `[skip ci]` / `[skip scalr ci]` (S5.7).
- `/scalr plan`, `/scalr apply` comments supported on GitLab; `/scalr approve` / `/scalr decline` only GitHub and Azure DevOps (S5.8).
- CLI-driven: `terraform login <account>.scalr.io` or `TF_TOKEN_<account>_scalr_io`; `backend "remote"` with hostname, organization = environment name or ID, workspaces.name; `cloud` block also supported (S5.9).
- From a CI job: VCS tasks (`scalr create-vcs-task`), workspace auto-queue must be Never; a GitLab CI example exists in Scalr's examples repo (S5.10, body not read).
- Keyless CI to Scalr API via workload identity providers: documented example is GitHub Actions only (S5.11). GitLab CI keyless sign-in to Scalr: NOT verified - say so.
- Contested: VCS-driven vs CLI-driven. Teach both sides; no verdict.

### Session 4
- AWS provider configuration auth: OIDC, IAM roles, access keys; "Use on apply-only" for read-only plan / write apply split (S3.4).
- AWS IdP URL `https://scalr.io`, exact match (S3.5). Audience: a name you choose (Scalr example `my-awesome-audience`), entered in the provider configuration (S3.6). Ironbark uses `ironbark-aws`.
- `sub` = `account:<account-name>:environment:<environment-name>:workspace:<workspace-name>` (names, not IDs) (S3.7). Trust policy keys `scalr.io:aud` (StringEquals) and `scalr.io:sub` (StringLike, wildcards supported) (S3.8).
- Source defects to flag: Scalr's AWS sub snippet ends "-prefix>-prefix>" (typo) and its trust policy example has a trailing comma (invalid JSON) (S3.7, S3.8).
- Run token claims incl. scalr_run_phase (plan or apply) (S3.10); `aud` of the generic `SCALR_OIDC_TOKEN` defaults to the account name, overridable with `SCALR_OIDC_AUD` (S3.6 note). Inference (ours, labelled): because a run can set its own audience, the audience is not a boundary between workspaces; the sub is.
- AWS lists Scalr as a shared OIDC provider whose trust policies must evaluate `scalr.io:sub`; otherwise MalformedPolicyDocument (S3.11). Shared issuer: every Scalr customer's tokens come from https://scalr.io.
- AWS: StringEquals exact; StringLike wildcards (S12.3). Wildcard-sub risk stated for GitHub; generalising it to Scalr is our inference (S12.4). Whether IAM rejects a bare `*` sub for Scalr: not verified.
- GitLab masked = hidden in job logs; protected = only on protected branches/tags (S11.1): both reduce exposure of a stored key, neither removes it.
- Seam: trust policy basics and the GitLab-to-AWS OIDC sub belong to learn-aws-foundation s4; link it.

### Session 5
- Policies stored in VCS, GitOps (S7.1). Inputs `tfrun` and `tfplan` (S7.2). Pre-plan (tfrun only) and/or post-plan (tfrun + tfplan), per group (S7.3).
- Package `terraform`; rule named `deny` returning strings; any value = failure (S7.4).
- Enforcement levels `hard-mandatory` (run errored), `soft-mandatory` (post-plan: users with `policy-checks:override` approve or deny; status policy_override), `advisory` (warning, run continues); plan-only runs: soft behaves as hard and fails the PR (S7.5, S6.4). Pre-plan soft-mandatory: "Awaiting policy override" before plan (S7.6).
- `scalr-policy.hcl` with `version = "v1"` and `policy "<name>" { enabled, enforcement_level }`; unlisted rego files ignored; linked via "Enforce run policy group"; can pin a Git tag (S7.7).
- Scalr example Rego reads the LAST action (`resource.change.actions[count(...) - 1]`) for its workspace case (S7.8). HashiCorp: valid actions lists incl. `["delete","create"]` and `["create","delete"]`; "just scan the list for "delete"" (S14.2). Teaching point: a database rule that reads only the last action misses a default replace. This is the bench's planted fault.
- Policy impact analysis, policy mocks (S7.9).
- OPA Terraform tutorial: `terraform show -json` then evaluate (S13.2). Rego "inspired by Datalog" (S13.1).
- Contrast (S15.5): HCP Terraform Sentinel levels Advisory/Soft mandatory/Hard mandatory; its OPA: advisory/mandatory.
- Contested: hard gates vs advisory in fast-moving teams. Teach both sides; the bench shows the cost of all-advisory but does not settle the argument.

### Session 6
- Apply Approval stage when auto-apply off; approvers hold `runs:apply`; also via Slack / Microsoft Teams; discard with `runs:apply` or `runs:cancel` (S8.1-8.2).
- Auto-apply goes plan -> apply "unless policy checks are enabled" (S6.5). Prod pattern: pre-plan policy denying `tfrun.workspace.auto_apply == true` (S8.3). No dedicated multi-approver prod feature found (not verified).
- Run statuses (API): incl. planned, policy_override, errored, applied (S6.4).
- Drift detection: per environment, schedule daily/weekly, runs only on workspaces with state and no apply in the period; Refresh-only or Plan mode; remediation Ignore / Sync State (refresh-only run) / Revert Infrastructure (plan and apply), both need `runs:create`; auto-pause after five consecutive failed or unactioned drift runs; not billed (S9.1-9.5).
- Environment promotion dev -> prod: Ironbark pattern (same commit, two workspaces, two policy groups); Scalr docs read do not name a "promotion" feature - teach it as a pattern, not a feature.
- IAM: roles + teams/users/service accounts + access policies at account, environment or workspace scope (S10.1); permission names (S10.2).

## Bench canon (session 6) - computed, python == node

Engine `assets/pac-live.js`, data `assets/pac-sample.js` (built by `materials/build_pac_sample.py`,
json.dumps), Python twin `materials/pac_reference.py`, comparison `materials/compare-ladder.py`
(exit 0 on match; `--plant` exits 1). Run 2026-12-01: 0 differences; planted fault detected.

Policy groups (constructed): `prod-guardrails` -> prod: required_tags soft-mandatory, no_public_s3
hard-mandatory, no_prod_db_delete hard-mandatory. `dev-guardrails` -> dev: required_tags advisory,
no_public_s3 hard-mandatory (no database rule). prod-lake auto-apply off; dev-lake auto-apply on.
Required tags: owner, cost_centre, data_class on aws_s3_bucket, aws_db_instance, aws_glue_job.

| Rung | Plan (constructed) | Workspace | Fails | Verdict | Status | On the MR |
|---|---|---|---|---|---|---|
| 1 | Retag the raw bucket | prod-lake | none | waits for approval | planned | passes |
| 2 | New archive bucket, no cost centre | prod-lake | required_tags (soft) on aws_s3_bucket.scan_archive | needs override | policy_override | fails the merge request |
| 3 | Exports bucket opened to the public | prod-lake | no_public_s3 (hard) on aws_s3_bucket_public_access_block.exports | blocked | errored | fails the merge request |
| 4 | Rename the orders database | prod-lake | no_prod_db_delete (hard) on aws_db_instance.orders, actions delete, create | blocked | errored | fails the merge request |
| 5 | Same rename, in dev | dev-lake | none | applies | applied | passes |

- As designed: **3 of 3** must-stop plans stopped, **2 of 2** good plans proceed, 0 warnings.
- Anti-lever, every policy advisory: **0 of 3** stopped, **3** bad plans reach AWS (tags, public, rds), **3** warnings printed.
- Break button, wildcard prod sub `account:ironbark:environment:*:workspace:*` (StringLike): admits go from **3** to **5**; intruders: **dev-lake -> ironbark-scalr-prod** and **prod-reporting -> ironbark-scalr-prod**.
- Planted fault (database rule reads only the last action): rung 4 becomes **waits for approval**; self-test FAILS, as it must.
- Session 4 sub tries (tokens admitted to the prod role): 1 StringEquals exact -> prod-lake only; 2 `...:environment:prod:workspace:*` -> prod-lake, prod-reporting; 3 `...:environment:*:workspace:prod-lake` -> prod-lake; 4 `account:*:...:prod-lake` -> prod-lake AND another Scalr customer; 5 `*` -> all 4.
- Session 2 variables: aws_region us-east-1 (workspace); cost_centre cc-410 (account, final); log_retention_days 90 (environment); lake_bucket_prefix ironbark-prod (environment, final).
- Session 1 placement: 6 moments onto merge request / plan / policy check / approval / apply / drift check (one each).

## Seams (link with absolute URLs; never reteach)

- learn-terraform: HCL, state, modules, reading plan symbols (s5 "Read a plan like a reviewer"), plan simulator, generic plan-on-PR and where Terraform runs (s6 "Plan on the PR, apply on merge"). https://phoebefu6.github.io/learn-terraform-with-phoebe/courses/05-read-a-plan-like-a-reviewer.html and .../06-plan-on-pr-apply-on-merge.html
- learn-gitlab b3-b6: .gitlab-ci.yml, variables, rules/needs, environments, manual gates. https://phoebefu6.github.io/learn-gitlab-with-phoebe/courses/b3-first-gitlab-ci-yml.html , .../b4-variables-artifacts-cache.html , .../b6-environments-deployments.html
- learn-aws-foundation s4: roles, trust policies, OIDC basics, wildcard-sub risk for GitLab. https://phoebefu6.github.io/learn-aws-foundation-with-phoebe/courses/04-roles-trust-and-oidc.html
- learn-aws b2: IAM policy syntax. https://phoebefu6.github.io/learn-aws-with-phoebe/courses/b2-iam-policies-as-code.html
- learn-dataops, learn-ai-governance: not taught here.
- Planned series siblings (no links): a data app on CloudFront/ALB/Fargate, an agent-ready platform: "elsewhere in the series".
- Banned sibling names: "plan simulator", "reviewer's checklist", "The gate, rehearsed on your laptop", widget prefixes awf-, xas-, gtl-.

## Not covered (honest list)

- Scalr pricing, plans, quotas, SSO setup, agent pools in depth, module registry, custom hooks beyond naming them, Slack/Teams setup.
- Commit or pipeline status written back to GitLab: not documented by Scalr (MR comments are). "Checks" are GitHub-only.
- Exact webhook events Scalr registers in GitLab; `/scalr approve` from GitLab (not supported per docs).
- Keyless GitLab CI sign-in to the Scalr API (only a GitHub Actions example is documented).
- The body of Scalr's example `.gitlab-ci.yml` (file exists, not read): our CI snippets are illustrative and labelled.
- Whether IAM rejects a bare `*` sub for Scalr; multi-approver production approvals in Scalr.
- Sentinel, Terraform tests, Terragrunt, Pulumi; HCP Terraform, Spacelift, env zero and Atlantis beyond one line each.
- No accounts: nothing here asks the learner to sign in anywhere; all output is illustrative and labelled.

## Corrections to the brief

1. "MR -> speculative plan, commit status back": Scalr documents MR COMMENTS for GitLab (with cost and OPA results); commit/pipeline status for GitLab is not documented and "checks" are GitHub-only. Pages say "a comment on the merge request".
2. Scalr calls a speculative plan a "dry run" (plan-only); pages use that term.
3. "Terraform/OpenTofu version per workspace": Scalr caps Terraform at 1.5.7; newer versions mean OpenTofu.
4. Audience: for AWS it is a name you choose, not fixed by Scalr; the security boundary is the sub.
5. Run approvals: there is no separate prod-approval feature in the docs read; it is the Apply Approval stage (`runs:apply`) plus auto-apply off, optionally enforced by a pre-plan policy.
6. "Environment promotion" is a pattern (same commit, two workspaces), not a named Scalr feature.
7. Palette: no vermilion reaches Delta E 10 from 214 siblings; best reachable in the family is #AB3B03 at 4.84 (nearest learn-team-management, learn-llm-inference).

## Citation appendix (form used on pages)

- Scalr docs, "Structuring Scalr", docs.scalr.io/docs/structuring-scalr, read 2026-12-01
- Scalr docs, "State Management", docs.scalr.io/docs/state-management, read 2026-12-01
- Scalr docs, "Remote Backends", docs.scalr.io/docs/remote-backends, read 2026-12-01
- Scalr docs, "Variables", docs.scalr.io/docs/variables, read 2026-12-01
- Scalr docs, "Provider Configurations", docs.scalr.io/docs/provider-configurations, read 2026-12-01
- Scalr docs, "AWS" (provider configuration), docs.scalr.io/docs/aws, read 2026-12-01
- Scalr docs, "IaC Platform", docs.scalr.io/docs/iac-platform, read 2026-12-01
- Scalr docs, "GitLab", docs.scalr.io/docs/gitlab, read 2026-12-01
- Scalr docs, "VCS Providers" / VCS-driven workspaces, docs.scalr.io/docs/vcs, read 2026-12-01
- Scalr docs, "CLI", docs.scalr.io/docs/cli, read 2026-12-01
- Scalr docs, "Workspaces: Runs", docs.scalr.io/docs/workspaces-runs, read 2026-12-01
- Scalr API reference, "Get a Run" (status values), docs.scalr.io/reference/get_run, read 2026-12-01
- Scalr docs, "Auto-Apply Runs", docs.scalr.io/docs/auto-apply-runs, read 2026-12-01
- Scalr docs, "Policy as Code (OPA)", docs.scalr.io/docs/policy-as-code, read 2026-12-01
- Scalr docs, "Examples / Use Cases", docs.scalr.io/docs/examples-use-cases, read 2026-12-01
- Scalr docs, "Drift Detection", docs.scalr.io/docs/drift-detector, read 2026-12-01
- Scalr docs, "Identity and Access Management", docs.scalr.io/docs/identity-and-access-management, read 2026-12-01
- GitLab docs, "CI/CD variables", docs.gitlab.com/ci/variables/, read 2026-12-01
- AWS IAM User Guide, "Create an OpenID Connect (OIDC) identity provider in IAM", read 2026-12-01
- AWS IAM User Guide, "Create a role for OpenID Connect federation", read 2026-12-01
- AWS IAM User Guide, "Condition operators", read 2026-12-01
- AWS IAM User Guide, secure-by-default shared OIDC providers (id_roles_providers_oidc_secure-by-default), read 2026-12-01
- OPA docs, "Policy Language", openpolicyagent.org/docs/policy-language, read 2026-12-01
- OPA docs, "Terraform", openpolicyagent.org/docs/terraform, read 2026-12-01
- HashiCorp, "JSON Output Format", developer.hashicorp.com/terraform/internals/json-format, read 2026-12-01
- HashiCorp, HCP Terraform docs and "Manage policy sets", read 2026-12-01
- Spacelift docs (docs.spacelift.io), env zero docs (docs.envzero.com), Atlantis guide (runatlantis.io/guide), read 2026-12-01
