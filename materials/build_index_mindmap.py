"""Write window.MINDMAP_DATA into index.html with json.dumps (never string interpolation)."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(HERE, "..", "index.html")
F = ["01-the-deploy-path-end-to-end.html", "02-accounts-environments-workspaces.html", "03-wiring-gitlab-to-scalr.html",
     "04-oidc-replaces-stored-keys.html", "05-policy-checks-stop-a-bad-plan.html", "06-approvals-drift-and-the-policy-gate-bench.html"]
S = [
    ("The deploy path,\nend to end", "#34D399", ["Why one place runs", "MR to apply, two runs", "Four questions"]),
    ("Account, envs,\nworkspaces", "#FBBF24", ["State per workspace", "Variable scopes", "Provider configurations"]),
    ("Wiring GitLab\nto Scalr", "#FBBF24", ["VCS provider", "Trigger patterns", "VCS or CLI-driven"]),
    ("OIDC replaces\nstored keys", "#FB923C", ["scalr.io sub claim", "Pinned trust policy", "Keys out of GitLab"]),
    ("Policy checks stop\na bad plan", "#FB923C", ["Policy groups", "Enforcement levels", "Rego on the plan"]),
    ("Approvals, drift\nand the bench", "#F87171", ["Apply approval", "Drift detection", "The policy gate bench"]),
]
data = {"title": "Platform as Code\nGitLab, Scalr, AWS", "centerColor": "#6A2402", "sessions": [
    {"label": l, "href": "courses/" + f, "color": c, "concepts": [{"label": x, "href": "courses/" + f} for x in cs]}
    for f, (l, c, cs) in zip(F, S)]}
html = open(P).read()
block = "<script>\nwindow.MINDMAP_DATA = " + json.dumps(data, indent=1) + ";\n</script>"
html, n = re.subn(r"<script>\nwindow\.MINDMAP_DATA = .*?;\n</script>", lambda m: block, html, flags=re.S)
assert n == 1
open(P, "w").write(html)
print("ok")
