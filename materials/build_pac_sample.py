"""Build assets/pac-sample.js: the CONSTRUCTED Ironbark Freight policy-gate bench data.

Every plan below is invented for teaching (Constructed Ironbark Freight example), but each one is in
the real Terraform JSON plan shape (resource_changes with address, type, name, change.actions,
before, after), as documented at https://developer.hashicorp.com/terraform/internals/json-format.
Run from the repo root:  python3 materials/build_pac_sample.py
The file is written with json.dumps, never string interpolation.
"""
import json, os

TAGS = {"owner": "data-platform", "cost_centre": "cc-410", "data_class": "internal"}
TAGS_MISSING = {"owner": "data-platform", "data_class": "internal"}  # no cost_centre


def rc(address, rtype, actions, before, after):
    return {"address": address, "mode": "managed", "type": rtype, "name": address.split(".")[-1],
            "change": {"actions": actions, "before": before, "after": after}}


PLANS = {
    "clean": {
        "label": "Retag the raw bucket",
        "workspace": "prod-lake",
        "should": "proceed",
        "story": "Adds the data_class tag to the raw bucket. One update, nothing created or destroyed.",
        "resource_changes": [
            rc("aws_s3_bucket.raw", "aws_s3_bucket", ["update"],
               {"bucket": "ironbark-raw", "tags": {"owner": "data-platform", "cost_centre": "cc-410"}},
               {"bucket": "ironbark-raw", "tags": TAGS}),
            rc("aws_s3_bucket.curated", "aws_s3_bucket", ["no-op"],
               {"bucket": "ironbark-curated", "tags": TAGS}, {"bucket": "ironbark-curated", "tags": TAGS}),
        ],
    },
    "tags": {
        "label": "New archive bucket, no cost centre",
        "workspace": "prod-lake",
        "should": "stop",
        "story": "Creates a bucket for old scan images. Someone copied the tags block from an older module that predates the cost_centre tag.",
        "resource_changes": [
            rc("aws_s3_bucket.scan_archive", "aws_s3_bucket", ["create"], None,
               {"bucket": "ironbark-scan-archive", "tags": TAGS_MISSING}),
            rc("aws_s3_bucket_public_access_block.scan_archive", "aws_s3_bucket_public_access_block", ["create"], None,
               {"bucket": "ironbark-scan-archive", "block_public_acls": True, "block_public_policy": True,
                "ignore_public_acls": True, "restrict_public_buckets": True}),
        ],
    },
    "public": {
        "label": "Exports bucket opened to the public",
        "workspace": "prod-lake",
        "should": "stop",
        "story": "A partner wants a download link, so the exports bucket's public access block is switched off. Tags are fine.",
        "resource_changes": [
            rc("aws_s3_bucket_public_access_block.exports", "aws_s3_bucket_public_access_block", ["update"],
               {"bucket": "ironbark-exports", "block_public_acls": True, "block_public_policy": True,
                "ignore_public_acls": True, "restrict_public_buckets": True},
               {"bucket": "ironbark-exports", "block_public_acls": True, "block_public_policy": False,
                "ignore_public_acls": True, "restrict_public_buckets": False}),
            rc("aws_s3_bucket_policy.exports", "aws_s3_bucket_policy", ["create"], None,
               {"bucket": "ironbark-exports", "principal": "*", "action": "s3:GetObject"}),
        ],
    },
    "rds": {
        "label": "Rename the orders database",
        "workspace": "prod-lake",
        "should": "stop",
        "story": "A tidy-up renames the database identifier. The plan line looks like one change; the actions say delete, then create.",
        "resource_changes": [
            rc("aws_db_instance.orders", "aws_db_instance", ["delete", "create"],
               {"identifier": "orders-db", "engine": "postgres", "tags": TAGS},
               {"identifier": "ironbark-orders", "engine": "postgres", "tags": TAGS}),
        ],
    },
    "rdsdev": {
        "label": "Same rename, in dev",
        "workspace": "dev-lake",
        "should": "proceed",
        "story": "The same commit, planned in the dev workspace. Dev's orders database holds constructed test rows that are rebuilt nightly.",
        "resource_changes": [
            rc("aws_db_instance.orders", "aws_db_instance", ["delete", "create"],
               {"identifier": "orders-db", "engine": "postgres", "tags": TAGS},
               {"identifier": "ironbark-orders", "engine": "postgres", "tags": TAGS}),
        ],
    },
}

# The three rules, in the same words as the page's Rego. Types are the taggable ones Ironbark uses.
POLICIES = {
    "required_tags": {"title": "Required tags", "keys": ["owner", "cost_centre", "data_class"],
                       "types": ["aws_s3_bucket", "aws_db_instance", "aws_glue_job"]},
    "no_public_s3": {"title": "No public S3", "flags": ["block_public_acls", "block_public_policy",
                                                        "ignore_public_acls", "restrict_public_buckets"]},
    "no_prod_db_delete": {"title": "No delete of a database", "types": ["aws_db_instance", "aws_rds_cluster"]},
}

# Policy groups (scalr-policy.hcl enforcement levels) and where they are linked.
GROUPS = {
    "prod-guardrails": {"environment": "prod", "levels": {
        "required_tags": "soft-mandatory", "no_public_s3": "hard-mandatory", "no_prod_db_delete": "hard-mandatory"}},
    "dev-guardrails": {"environment": "dev", "levels": {
        "required_tags": "advisory", "no_public_s3": "hard-mandatory"}},
}

# Scalr account / environments / workspaces (names: the OIDC sub claim uses names, not IDs).
WORKSPACES = {
    "dev-lake": {"environment": "dev", "auto_apply": True, "aws_account": "111122223333",
                 "role": "arn:aws:iam::111122223333:role/ironbark-scalr-dev"},
    "prod-lake": {"environment": "prod", "auto_apply": False, "aws_account": "444455556666",
                  "role": "arn:aws:iam::444455556666:role/ironbark-scalr-prod"},
    "prod-reporting": {"environment": "prod", "auto_apply": False, "aws_account": "444455556666",
                       "role": "arn:aws:iam::444455556666:role/ironbark-scalr-reporting"},
}
ACCOUNT = "ironbark"
AUDIENCE = "ironbark-aws"

# Trust policies on the AWS side: the condition on scalr.io:sub for each role.
TRUST = {
    "pinned": {
        "arn:aws:iam::111122223333:role/ironbark-scalr-dev": ["StringEquals", "account:ironbark:environment:dev:workspace:dev-lake"],
        "arn:aws:iam::444455556666:role/ironbark-scalr-prod": ["StringEquals", "account:ironbark:environment:prod:workspace:prod-lake"],
        "arn:aws:iam::444455556666:role/ironbark-scalr-reporting": ["StringEquals", "account:ironbark:environment:prod:workspace:prod-reporting"],
    },
    "wildcard": {
        "arn:aws:iam::111122223333:role/ironbark-scalr-dev": ["StringEquals", "account:ironbark:environment:dev:workspace:dev-lake"],
        "arn:aws:iam::444455556666:role/ironbark-scalr-prod": ["StringLike", "account:ironbark:environment:*:workspace:*"],
        "arn:aws:iam::444455556666:role/ironbark-scalr-reporting": ["StringEquals", "account:ironbark:environment:prod:workspace:prod-reporting"],
    },
}

# Tokens that exist in the world: Ironbark's three workspaces, plus a workspace in ANOTHER Scalr
# account (scalr.io is one issuer shared by every Scalr customer).
TOKENS = [
    {"who": "Ironbark dev-lake", "sub": "account:ironbark:environment:dev:workspace:dev-lake", "ours": True},
    {"who": "Ironbark prod-lake", "sub": "account:ironbark:environment:prod:workspace:prod-lake", "ours": True},
    {"who": "Ironbark prod-reporting", "sub": "account:ironbark:environment:prod:workspace:prod-reporting", "ours": True},
    {"who": "Another Scalr customer", "sub": "account:quokka-labs:environment:prod:workspace:prod-lake", "ours": False},
]

# Session 4 exercise: candidate sub conditions the learner can try.
SUB_TRIES = [
    ["StringEquals", "account:ironbark:environment:prod:workspace:prod-lake"],
    ["StringLike", "account:ironbark:environment:prod:workspace:*"],
    ["StringLike", "account:ironbark:environment:*:workspace:prod-lake"],
    ["StringLike", "account:*:environment:prod:workspace:prod-lake"],
    ["StringLike", "*"],
]

# Session 2 exercise: variable scopes (broad to narrow) with the final flag.
VARS = {
    "scopes": ["account", "environment", "workspace"],
    "cases": [
        {"key": "aws_region", "account": ["eu-west-1", False], "environment": None, "workspace": ["us-east-1", False]},
        {"key": "cost_centre", "account": ["cc-410", True], "environment": None, "workspace": ["cc-999", False]},
        {"key": "log_retention_days", "account": ["30", False], "environment": ["90", False], "workspace": None},
        {"key": "lake_bucket_prefix", "account": None, "environment": ["ironbark-prod", True], "workspace": ["ironbark-test", False]},
    ],
}

# Session 1 exercise: the six moments of a risky change, each placed on the stage that should catch it.
STAGES = ["merge request", "plan", "policy check", "approval", "apply", "drift check"]
MOMENTS = [
    ["Someone edits the exports bucket from a laptop with a stored admin key", "merge request"],
    ["Nobody sees that the rename means delete then create", "plan"],
    ["Public access is switched off with no rule to refuse it", "policy check"],
    ["The change goes to prod with no named person saying yes", "approval"],
    ["Two people apply at once and the state file is overwritten", "apply"],
    ["A console click a week later quietly reverts a setting", "drift check"],
]

data = {
    "meta": {
        "case": "Constructed Ironbark Freight example",
        "read": "2026-12-01",
        "account": ACCOUNT,
        "audience": AUDIENCE,
        "issuer": "https://scalr.io",
    },
    "plans": PLANS,
    "ladder": ["clean", "tags", "public", "rds", "rdsdev"],
    "policies": POLICIES,
    "groups": GROUPS,
    "workspaces": WORKSPACES,
    "trust": TRUST,
    "tokens": TOKENS,
    "subTries": SUB_TRIES,
    "vars": VARS,
    "stages": STAGES,
    "moments": MOMENTS,
}

here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "..", "assets", "pac-sample.js")
with open(out, "w") as f:
    f.write("/* pac-sample.js - generated by materials/build_pac_sample.py with json.dumps. CONSTRUCTED Ironbark Freight data. */\n")
    f.write("window.PAC_DATA = " + json.dumps(data, indent=1, sort_keys=True) + ";\n")
with open(os.path.join(here, "pac-data.json"), "w") as f:
    json.dump(data, f, indent=1, sort_keys=True)
print("wrote", out, os.path.getsize(out), "bytes")
