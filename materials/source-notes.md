# Source notes - Platform as Code: GitLab, Scalr, AWS

Date read: 2026-12-01. Every fact: statement / exact term / evidence quote (under 20 words) / URL / tier.
Tiers: read-at-source = the page text was fetched and read on the date above. reported = only a secondary source says it. not verified = looked for, not found.
Scalr pages were read as raw markdown (append `.md` to any docs.scalr.io/docs URL). Page "updatedAt" stamps seen: 2025-08 to 2026-11-30.

---

## 1. Scalr hierarchy, state

1.1 Account scope is where the central admin team works and creates objects that it assigns down.
- Term: "account scope" (also "admin scope")
- Quote: "the account scope is where the administration team manages all of the environments."
- URL: https://docs.scalr.io/docs/structuring-scalr
- Tier: read-at-source

1.2 Environments group workspaces, teams, policies and variables; access is explicit.
- Term: "Environment Scope"
- Quote: "Environments are isolated groupings of workspaces, teams, policies, variables, and more."
- Quote 2: "Users and teams can only access environments to which they have been given explicit permissions."
- URL: https://docs.scalr.io/docs/structuring-scalr
- Tier: read-at-source

1.3 Objects assigned to an environment are inherited by all its workspaces and cannot be removed by end users.
- Quote: "all workspaces in that environment will inherit it, and end users are not able to change or remove it."
- URL: https://docs.scalr.io/docs/structuring-scalr
- Tier: read-at-source

1.4 Workspaces are children of an environment; runs execute there; one state file each.
- Term: "Workspaces"
- Quote: "This is where Terraform and OpenTofu runs are executed, the state is stored"
- Quote 2: "Each workspace is linked to a single state file."
- URL: https://docs.scalr.io/docs/structuring-scalr
- Tier: read-at-source

1.5 OPA policy groups are created at admin scope then assigned to environments.
- Quote: "OPA policy groups must be created at the admin scope. The policy group is then assigned to an environment."
- URL: https://docs.scalr.io/docs/structuring-scalr
- Tier: read-at-source

1.6 Default state storage: Scalr-managed bucket, AES 256, all previous versions kept.
- Term: "Scalr Backend w/ Scalr State Storage" (default)
- Quote: "stored in a Scalr-managed bucket in Google Compute Cloud in the US Central region."
- Quote 2: "Scalr will store not only the current state but all previous state files as well"
- URL: https://docs.scalr.io/docs/state-management
- Tier: read-at-source

1.7 Customer bucket option is called a storage profile (AWS, Azure or GCP bucket).
- Term: "Storage Profiles"
- Quote: "you can store state and other blob objects in a GCP, Azure, or AWS bucket."
- URL: https://docs.scalr.io/docs/state-management
- Tier: read-at-source

1.8 State locking: guaranteed with the Scalr backend; with a non-Scalr backend it is the backend's job.
- Term: "Guaranteed state locking."
- Quote: "Scalr cannot guarantee state locking, as a third party can update the backend outside of Scalr."
- URL: https://docs.scalr.io/docs/remote-backends
- Tier: read-at-source

1.9 State rollback and read permission.
- Term: "Rollback"; permission `state-versions:read`
- Quote: "allows you to easily rollback to a previous state file in the event of an error or corrupt file."
- Quote 2: "The permission `state-versions:read` must be granted for a user to read state."
- URL: https://docs.scalr.io/docs/state-management
- Tier: read-at-source

1.10 Workspaces can also be locked (API endpoints "Lock a Workspace", "Unlock a Workspace"); environments too ("Environment Locking").
- Quote: "This endpoint locks a workspace."
- URL: https://docs.scalr.io/llms.txt (index of https://docs.scalr.io/reference/lock_workspace)
- Tier: read-at-source (index line only; endpoint page not opened)

## 2. Variables

2.1 Two kinds: Terraform variables and shell variables.
- Terms: "Terraform variables", "shell variables" (API field `category`: `terraform` or `shell`)
- Quote: "Terraform variables are strongly typed parameters defined within your infrastructure code"
- Quote 2: "shell variables are untyped values stored within a command-line session"
- URL: https://docs.scalr.io/docs/variables
- Tier: read-at-source

2.2 Scopes broadest to narrowest: Account, Environment, Variable sets, Workspace, Run. Narrower overrides broader.
- Quote: "a variable defined at a narrower scope overrides the same key from a broader scope unless the broader variable is marked final."
- Variable sets: "Override account and environment values, but lose to the workspace itself."
- Run: "Overrides everything else, but is not reused on subsequent runs."
- URL: https://docs.scalr.io/docs/variables
- Tier: read-at-source

2.3 Final flag locks a value against narrower overrides.
- Term: `final`
- Quote: "Variables marked as `final` at any scope cannot be overridden at a narrower scope."
- URL: https://docs.scalr.io/docs/variables
- Tier: read-at-source

2.4 .tfvars files beat UI values unless the UI variable is final.
- Quote: "Values defined in the `.tfvars` files have a higher priority than ones set in the Scalr UI/backend."
- URL: https://docs.scalr.io/docs/variables
- Tier: read-at-source

2.5 Sensitive variables are masked; once sensitive, cannot be reverted.
- Term: `sensitive`
- Quote: "By default, sensitive variables are masked in the UI, logs, and all outputs."
- Quote 2: "Once `true`, it cannot be reverted to `false`, and the value can no longer be read back through the API."
- URL: https://docs.scalr.io/docs/variables
- Tier: read-at-source

2.6 Variable sets conflict rule: first-created set wins.
- Quote: "When two variable sets linked to the same workspace define the same key and category, the set that was created first wins."
- URL: https://docs.scalr.io/docs/variables
- Tier: read-at-source

## 3. Provider configurations and AWS OIDC

3.1 What they are: credentials stored at account scope, shared down, injected into runs.
- Term: "Provider configurations"
- Quote: "stored centrally at the Scalr account scope, shared with environments and/or workspaces, and automatically passed into the runs."
- URL: https://docs.scalr.io/docs/provider-configurations
- Tier: read-at-source

3.2 Default per environment; otherwise set per workspace. Defaults are set in the environment object.
- Quote: "If a configuration is set as the default for an environment, all workspaces will inherit that configuration as needed."
- Quote 2: "If no default is selected, then the configuration must be defined at the workspace level."
- Terraform attribute: `default_provider_configurations` on `scalr_environment`; `provider_configuration { id, alias }` on `scalr_workspace`
- URL: https://docs.scalr.io/docs/provider-configurations
- Tier: read-at-source

3.3 Do not add an empty provider block; Scalr injects it.
- Quote: "do not add an empty provider configuration in the Terraform code as Scalr will automatically inject it for you."
- URL: https://docs.scalr.io/docs/provider-configurations
- Tier: read-at-source

3.4 AWS auth types: OIDC, IAM Roles, access keys. Plan vs apply credential split via "Use on apply-only".
- Quote: "authenticate through OIDC, IAM Roles, or access keys"
- Quote 2: "using read-only credentials during plan and write credentials only during apply."
- URL: https://docs.scalr.io/docs/aws
- Tier: read-at-source

3.5 AWS OIDC: identity provider URL is https://scalr.io, exact match.
- Quote: "Enter the provider URL: <https://scalr.io> (this must be an exact match)."
- URL: https://docs.scalr.io/docs/aws
- Tier: read-at-source

3.6 Audience: user-chosen name set on the AWS IdP, then entered in Scalr (example value `my-awesome-audience`). Not fixed by Scalr for AWS.
- Quote: "Set the Audience name."
- Quote 2: "Enter the **Audience** you selected during the role creation."
- URL: https://docs.scalr.io/docs/aws
- Tier: read-at-source
- Note: the general run OIDC token (section 3.9) defaults `aud` to the account name, overridable with shell variable `SCALR_OIDC_AUD`. The AWS page does not reconcile the two; treat the AWS provider configuration audience field as the source for AWS.

3.7 Sub claim FORMAT (AWS page snippet, copied exactly, including an apparent typo at the end):
```
"StringLike": {
  "scalr.io:sub": "account:<account-name>:environment:<environment-names-prefix>:workspace:<workspace-names-prefix>-prefix>"
}
```
- Quote: "Wildcards `*` are supported."
- URL: https://docs.scalr.io/docs/aws
- Tier: read-at-source
- Clean form stated on the runs page: "The sub claim always uses the format `account:`<account-name>`:environment:`<environment-name>`:workspace:`<workspace-name>" (https://docs.scalr.io/docs/workspaces-runs, read-at-source). The sub uses NAMES, not IDs.

3.8 Full AWS trust policy example from Scalr docs (copied exactly, keys and values; note trailing comma after the second sub value is in the source and is invalid JSON):
```
{
	"Version": "2012-10-17",
	"Statement": [
		{
			"Effect": "Allow",
			"Principal": {
				"Federated": "arn:aws:iam::1111111111:oidc-provider/scalr.io"
			},
			"Action": "sts:AssumeRoleWithWebIdentity",
			"Condition": {
				"StringEquals": {
					"scalr.io:aud": "my-awesome-audience"
				},
				"StringLike": {
					"scalr.io:sub": [
            "account:mycorp:environment:development-*:workspace:*",
            "account:mycorp:environment:qa-*:workspace:*",
          ]
				}
			}
		}
	]
}
```
- Condition keys: `scalr.io:aud` (StringEquals), `scalr.io:sub` (StringLike)
- URL: https://docs.scalr.io/docs/aws
- Tier: read-at-source

3.9 Scalr steps and Terraform example: Account scope > Provider configurations; Authentication type OIDC; role ARN; audience. `credentials_type = "oidc"`, `role_arn`, `audience`.
- Quote: "After the provider configuration is created, share it with the environments and link it to workspaces."
- URL: https://docs.scalr.io/docs/aws
- Tier: read-at-source

3.10 Run OIDC token claims (generic token, `SCALR_OIDC_TOKEN`): iss https://scalr.io; discovery at https://scalr.io/.well-known/openid-configuration; claims aud, exp, iat, iss, jti, nbf, ref, scalr_account_id, scalr_account_name, scalr_environment_id, scalr_environment_name, scalr_run_id, scalr_run_phase, scalr_tags, scalr_workspace_id, scalr_workspace_name, sub.
- Quote: "The issuer (iss) is always <https://scalr.io>"
- Quote 2: "Scalr run phase is plan or apply, so you can grant different permissions to each phase."
- URL: https://docs.scalr.io/docs/workspaces-runs (section "OIDC connect")
- Tier: read-at-source

3.11 AWS lists Scalr as a shared OIDC provider whose role trust policies must evaluate `scalr.io:sub`.
- Table row: Scalr / https://scalr.io / sub / scalr.io:sub
- Quote: "the role creation or update will fail with a MalformedPolicyDocument error."
- URL: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_oidc_secure-by-default.html
- Tier: read-at-source

## 4. IaC platform per workspace

4.1 Each workspace picks Terraform or OpenTofu; Terraform capped at 1.5.7.
- Term: "IAC Platform/Pipeline Settings"
- Quote: "Terraform can be used up until version 1.5.7, anything beyond that should use Opentofu."
- URL: https://docs.scalr.io/docs/iac-platform
- Tier: read-at-source

4.2 Auto version from required_version in the root module only.
- Quote: "resolved from the required_version constraint in the root module only"
- URL: https://docs.scalr.io/docs/iac-platform
- Tier: read-at-source

## 5. VCS: GitLab, VCS-driven and CLI-driven workspaces

5.1 GitLab connection: account scope Integrations; GitLab or GitLab Enterprise (on-prem); OAuth application with scopes Confidential, api, read_repository, profile; authenticating user needs maintainer.
- Quote: "the user who does the authentication needs at least the `maintainer` role in Gitlab"
- URL: https://docs.scalr.io/docs/gitlab
- Tier: read-at-source

5.2 Self-managed GitLab network settings to allow webhooks to local network.
- Quote: "Allow requests to the local network from webhooks and services"
- URL: https://docs.scalr.io/docs/gitlab
- Tier: read-at-source
- Note: the docs say Scalr registers webhooks (via VCS agent pool text) but give no webhook setup steps for the user. Exact webhook events: not verified.

5.3 Merge request feedback in GitLab is via comments (Scalr calls them "Pull Request Comments"), including cost and OPA results; must be enabled on the integration.
- Quote: "The cost and OPA results will also be displayed"
- URL: https://docs.scalr.io/docs/gitlab
- Tier: read-at-source
- GitLab commit status / pipeline status: not verified. "Checks" are stated as GitHub-only: "Note: Checks are only available for GitHub" (https://docs.scalr.io/docs/vcs).

5.4 VCS workspace settings: Terraform Working Directory, Trigger Strategy (Any Changes, Trigger Patterns, Directories with trigger prefixes), branch.
- Quote: "Patterns can be used in combination with a working directory, but not with trigger prefixes."
- Example patterns: `my/awesome/workdir/`, `modules/core/iam/teams`, `!*.md`
- URL: https://docs.scalr.io/docs/vcs
- Tier: read-at-source

5.5 On MR/PR open: dry run (plan-only) if working directory or trigger pattern affected.
- Quote: "Scalr will execute a dry run (plan-only) upon creating a pull request against the branch the workspace is linked to"
- URL: https://docs.scalr.io/docs/vcs
- Tier: read-at-source

5.6 On merge: apply, result posted back to the same PR.
- Quote: "Scalr will execute an apply when the pull request is merged"
- URL: https://docs.scalr.io/docs/workspaces-runs
- Tier: read-at-source

5.7 Skip commits with `[skip ci]` or `[skip scalr ci]` in the head commit first line.
- Quote: "Use `[skip scalr ci]` to avoid conflict with other CI tools that use the same message."
- URL: https://docs.scalr.io/docs/vcs
- Tier: read-at-source

5.8 Atlantis-style comment commands `/scalr plan`, `/scalr apply` supported on GitHub, GitLab, Azure DevOps; `/scalr approve` / `/scalr decline` only GitHub and Azure DevOps.
- Quote: "As of right now, GitHub and Azure DevOps are supported; other VCS providers will be added soon."
- URL: https://docs.scalr.io/docs/workspaces-runs
- Tier: read-at-source

5.9 CLI-driven workspace: `terraform login <account-name>.scalr.io` or `TF_TOKEN_<account-name>_scalr_io`; `backend "remote"` with hostname, organization = environment name or ID, workspaces.name; `cloud` block with tags also supported.
- Quote: "The environment ID or name can be used as the organization."
- URL: https://docs.scalr.io/docs/cli
- Tier: read-at-source

5.10 Runs from a CI job: "VCS Tasks" via `scalr create-vcs-task --repository-id --branch --commit-sha`; workspace auto-queue must be Never; GitLab CI example exists (`.gitlab-ci.yml` in github.com/Scalr/vcs-tasks-examples).
- Quote: "Ensure your workspaces have appropriate `auto-queue-runs` setting. It has to be set to `Never`."
- URL: https://docs.scalr.io/docs/vcs ; https://github.com/Scalr/vcs-tasks-examples
- Tier: read-at-source (repo file list and README read; .gitlab-ci.yml body not opened)

5.11 Keyless CI auth to Scalr API: Workload Identity Providers + service account assume policy (documented example is GitHub Actions only).
- Quote: "The example below uses GitHub Actions; please open a ticket if you have questions about a different third-party connection."
- URL: https://docs.scalr.io/docs/identity-and-access-management
- Tier: read-at-source. GitLab CI as workload identity provider: not verified.

## 6. Run stages and statuses

6.1 Stage order: Pre-Init, Terraform/Tofu Init, Pre-Plan, Terraform/Tofu Plan, Post-Plan, OPA Approval, Apply Approval, Pre-Apply, Terraform/Tofu Apply, Post Apply. Required: Init, Plan, Apply.
- Quote: "No matter what the entry point for a run is, they will follow this workflow"
- URL: https://docs.scalr.io/docs/workspaces-runs
- Tier: read-at-source

6.2 Dry run = plan only; with changes it goes through cost estimate and policy check; else "no changes".
- Quote: "If there are changes, the run will go through the cost-estimation and policy check phase."
- URL: https://docs.scalr.io/docs/workspaces-runs
- Tier: read-at-source

6.3 Run modes in UI: Plan & Apply, Plan Only, Refresh-only, Skip Refresh, Replace, Target Resources.
- URL: https://docs.scalr.io/docs/workspaces-runs
- Tier: read-at-source

6.4 Run status enum (API): pending, pre_plan_queued, pre_plan_running, pre_plan_finished, plan_queued, planning, planned, confirmed, discarded, planned_and_finished, planned_and_saved, post_plan_running, post_plan_finished, cost_estimating, cost_estimated, policy_checking, policy_override, policy_checked, pre_apply_queued, pre_apply_running, pre_apply_finished, apply_queued, applying, applied, post_apply_running, post_apply_finished, errored, canceled.
- Quote (policy_override): "at least one `soft-mandatory` policy failed, so an apply cannot proceed without approval"
- URL: https://docs.scalr.io/reference/get_run (raw .md)
- Tier: read-at-source

6.5 Auto-apply skips the approval step unless policy checks stop it.
- Term: "Auto-Apply Runs"
- Quote: "run will automatically go from the plan to the apply (unless policy checks are enabled)."
- URL: https://docs.scalr.io/docs/auto-apply-runs
- Tier: read-at-source

## 7. OPA in Scalr

7.1 Policies live in VCS, managed GitOps style.
- Quote: "it is stored in a VCS provider and managed through a GitOps model."
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

7.2 Two input sections: `tfrun` (run context) and `tfplan` (plan JSON). Imports: `import input.tfrun as tfrun`, `import input.tfplan as tfplan`.
- Quote: "There are two main sections that the policies can evaluate, the `tfplan` and `tfrun`."
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

7.3 Stages: pre-plan (tfrun only) and/or post-plan (tfrun + tfplan); chosen per policy group.
- Quote: "Scalr implements OPA checks in two different stages: pre-plan and/or post-plan."
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

7.4 Package must be `terraform`; rule must be `deny` returning strings; any value = failure.
- Quote: "Scalr requires that the OPA evaluation returns an array of strings named `deny`."
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

7.5 Enforcement levels (exact strings in scalr-policy.hcl): `hard-mandatory`, `soft-mandatory`, `advisory`.
- Hard Mandatory: "Causes the run to go into an errored state with an error message."
- Soft Mandatory (post-plan): "users with the permission `policy-checks:override` can approve or deny the run."
- Advisory: "Provides a warning only; the run will continue."
- Plan-only runs: "soft-mandatory policies behave like hard mandatory and will fail the PR."
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

7.6 Pre-plan soft-mandatory waits in "Awaiting policy override" before the plan starts.
- Quote: "Causes the run to wait in the \"Awaiting policy override\" state before the plan starts."
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

7.7 Policy group = repo of rego files + `scalr-policy.hcl` (version required; unlisted files ignored). Created at account scope Integrations > OPA; linked via "Enforce run policy group" to environments. Can pin to a Git tag.
- scalr-policy.hcl shape:
```
version = "v1"

policy "terraform_min_version" {
  enabled = true
  enforcement_level = "hard-mandatory"
}
```
- Quote: "If a the name of the rego file is not included in the `scalr-policy.hcl`, then it will be ignored."
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

7.8 Example Rego (post-plan, resource_changes) from Scalr examples:
```
package terraform
import rego.v1
import input.tfplan as tfplan
deny contains "Can not destroy workspace with active state" if {
    resource := tfplan.resource_changes[_]
    "delete" == resource.change.actions[count(resource.change.actions) - 1]
    "scalr_workspace" == resource.type
    resource.change.before.has_resources
}
```
- Pre-plan example: `deny contains "auto-apply is not allowed" if { tfrun.workspace.auto_apply == true }`
- URL: https://docs.scalr.io/docs/examples-use-cases
- Tier: read-at-source

7.9 Policy Impact Analysis previews a policy PR against workspaces; Policy Mocks downloadable per run.
- Quote: "Similar to a Terraform dry run, but for OPA!"
- URL: https://docs.scalr.io/docs/policy-as-code
- Tier: read-at-source

## 8. Approvals before apply

8.1 Apply Approval stage exists when auto-apply is off; approver needs `runs:apply`; also via Slack / Microsoft Teams.
- Quote: "Users with `runs:apply` will be able to approve this stage."
- URL: https://docs.scalr.io/docs/workspaces-runs
- Tier: read-at-source

8.2 Discard rights: `runs:apply` or `runs:cancel`.
- Quote: "Users with the `runs:cancel` permission can discard runs waiting on approval."
- URL: https://docs.scalr.io/docs/workspaces-runs
- Tier: read-at-source

8.3 Pattern for prod: pre-plan policy denying `tfrun.workspace.auto_apply == true` ("Prevent Auto-Apply"). Scheduled applies also exist. A dedicated "prod approval" feature beyond these: not verified.
- URL: https://docs.scalr.io/docs/examples-use-cases
- Tier: read-at-source

## 9. Drift detection

9.1 Enabled per environment with a schedule; optional 4-hour window; filter by tags, environment types, name pattern.
- Quote: "drift detection can be enabled per environment."
- URL: https://docs.scalr.io/docs/drift-detector
- Tier: read-at-source

9.2 Runs only if workspace has active state and no apply in the period (daily = 24h, weekly = 7 days).
- Quote: "daily - in the last 24 hours, weekly - in the last 7 days."
- URL: https://docs.scalr.io/docs/drift-detector
- Tier: read-at-source

9.3 Run modes: Refresh-Only (sees ignore_changes) or Plan.
- URL: https://docs.scalr.io/docs/drift-detector
- Tier: read-at-source

9.4 Remediation: Ignore, Sync State (refresh-only run), Revert Infrastructure (plan & apply run); both need `runs:create`.
- Quote: "a `plan & apply` run will be triggered to rollback infrastructure to the previous state."
- URL: https://docs.scalr.io/docs/drift-detector
- Tier: read-at-source

9.5 Auto-pause after five consecutive failed or unactioned drift runs; drift runs not billed.
- Quote: "Drift detection runs do **NOT** count toward billing."
- URL: https://docs.scalr.io/docs/drift-detector
- Tier: read-at-source

## 10. Scalr IAM

10.1 Model: Roles (system or custom) + Teams/Users/service accounts + Access Policies at account, environment or workspace scope.
- Quote: "Access policies are the combination of a user, team, or service account and a role."
- URL: https://docs.scalr.io/docs/identity-and-access-management
- Tier: read-at-source

10.2 Permission names seen in docs: `policy-checks:override`, `runs:apply`, `runs:cancel`, `runs:create`, `state-versions:read`, `workspaces:read`, `workspaces:set-schedule`, `runs-queue:read`, `environments:read`, `plans:read-json-output`, `modules:*`, `accounts:read`.
- URLs: https://docs.scalr.io/docs/workspaces-runs ; https://docs.scalr.io/docs/identity-and-access-management ; https://docs.scalr.io/docs/drift-detector
- Tier: read-at-source

## 11. GitLab CI/CD variables

11.1 Protected = only on protected branches/tags. Masked = hidden in job logs. "Masked and hidden" also hides in settings UI.
- Protected quote: "available only to pipelines that run on protected branches or protected tags."
- Masked quote: "prevent its value from appearing in job logs."
- URL: https://docs.gitlab.com/ci/variables/
- Tier: read-at-source

## 12. AWS IAM OIDC

12.1 IAM OIDC identity provider: provider URL must begin https://, no port, unique per account; audience = client ID.
- Quote: "The aud claim must match the Audience value when creating your IAM OIDC identity provider."
- URL: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_create_oidc.html
- Tier: read-at-source

12.2 Trust policy condition keys use the provider URL as prefix with `:aud` (and `:sub`).
- Quote: "use the fully qualified URL of the OIDC IdP with the `aud` context key"
- URL: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_create_for-idp_oidc.html
- Tier: read-at-source

12.3 StringEquals vs StringLike.
- StringEquals: "Exact matching, case sensitive"
- StringLike: "Case-sensitive matching. The values can include multi-character match wildcards (*)"
- URL: https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_condition_operators.html
- Tier: read-at-source

12.4 Wildcard sub risk (stated for GitHub; same logic applies to any shared IdP, that generalisation is ours).
- Quote: "GitHub Actions from organizations or repositories outside of your control are able to assume roles"
- Also: IAM rejects GitHub sub that is "solely a wildcard character (* and ?) or null."
- URL: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_create_for-idp_oidc.html
- Tier: read-at-source

## 13. OPA basics and Terraform tutorial

13.1 Rego: declarative, built for JSON.
- Quote: "Rego was inspired by Datalog and extends it to support structured document models such as JSON."
- URL: https://www.openpolicyagent.org/docs/policy-language
- Tier: read-at-source

13.2 OPA Terraform tutorial: `terraform plan --out tfplan.binary`, then `terraform show -json tfplan.binary > tfplan.json`; `opa exec --decision terraform/analysis/authz --bundle policy/ tfplan.json`; policy uses `import input as tfplan`, walks `tfplan.resource_changes` and `change.actions`; also a `deny contains msg if` example.
- Quote: "Use the command terraform show to convert the Terraform plan into JSON so that OPA can read the plan."
- URL: https://www.openpolicyagent.org/docs/terraform
- Tier: read-at-source

## 14. Terraform JSON plan format

14.1 resource_changes fields: address, mode, type, name, change (actions, before, after, after_unknown).
- Quote: "\"address\" is the full absolute address of the resource instance this change applies to"
- URL: https://developer.hashicorp.com/terraform/internals/json-format
- Tier: read-at-source

14.2 Valid change.actions: ["no-op"], ["create"], ["read"], ["update"], ["delete", "create"], ["create", "delete"], ["delete"]. The two replace forms exist so callers can scan for "delete".
- Quote: "just scan the list for \"delete\" to recognize all three situations"
- URL: https://developer.hashicorp.com/terraform/internals/json-format
- Tier: read-at-source

14.3 before/after: before unset for create, after unset for delete, identical for no-op; after can be incomplete.
- Quote: "The \"after\" value will be incomplete if there are values within it that won't be known until after apply."
- URL: https://developer.hashicorp.com/terraform/internals/json-format
- Tier: read-at-source

## 15. Alternatives (one line each)

15.1 HCP Terraform: "HCP Terraform is an application that helps teams use Terraform together." https://developer.hashicorp.com/terraform/cloud-docs - read-at-source
15.2 Spacelift: "Spacelift Deploy blends a regular CI's versatility with the methodological rigor of a specialized, security-conscious infrastructure tool." (product renamed "Spacelift Deploy") https://docs.spacelift.io/ - read-at-source
15.3 env zero (formerly env0; docs.env0.com redirects to docs.envzero.com): "an IaC platform for Terraform, OpenTofu, and Pulumi." https://docs.envzero.com/docs/getting-started - read-at-source
15.4 Atlantis: "Atlantis is an application for automating Terraform via pull requests." Self-hosted: "deployed as a standalone application into your infrastructure." https://www.runatlantis.io/guide/ - read-at-source
15.5 HCP Terraform enforcement names (contrast): Sentinel = Advisory, Soft mandatory, Hard mandatory; OPA = advisory, mandatory; newer "Terraform policy" = Advisory, Mandatory overridable, Mandatory. Overrides need "Manage Policy Overrides" permission.
- Quote: "OPA provides two policy enforcement levels: advisory ... mandatory"
- URL: https://developer.hashicorp.com/terraform/cloud-docs/policy-enforcement/manage-policy-sets
- Tier: read-at-source

---

## Could not verify

- GitLab commit status / pipeline status written back by Scalr: no Scalr page states it; only MR comments are documented for GitLab ("Checks" are GitHub-only).
- Exact webhook events Scalr registers in GitLab, and the exact OAuth token type stored: not documented on the GitLab page.
- `/scalr approve` / `/scalr decline` from GitLab MR comments: docs say GitHub and Azure DevOps only.
- GitLab CI as a Scalr Workload Identity Provider (keyless CI to Scalr API): only a GitHub Actions example is documented.
- Body of `.gitlab-ci.yml` in github.com/Scalr/vcs-tasks-examples: file exists, contents not read.
- Whether the AWS provider-configuration OIDC token uses the same `aud` default (account name) as the generic `SCALR_OIDC_TOKEN`: AWS page uses a user-chosen audience; relationship not stated.
- Any dedicated "production approval" or multi-approver feature in Scalr beyond Apply Approval + `runs:apply`: not found.
- A Scalr doc page named "Assign Policies" or IAM page listing system role names with their full permission sets: system role "user" is named; full lists not read.
- Terraform JSON `["forget"]` action: not listed on the page read.
- Two source defects to warn learners about: the AWS sub snippet ends "...<workspace-names-prefix>-prefix>" and the trust policy example has a trailing comma (invalid JSON).
