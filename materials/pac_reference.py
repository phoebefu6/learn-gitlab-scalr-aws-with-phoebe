"""Python twin of assets/pac-live.js. Reads materials/pac-data.json (same data as pac-sample.js) and
prints canon() as JSON.  python3 materials/pac_reference.py [--plant]
--plant breaks the database rule the classic way (read only the last action) so compare-ladder.py
can prove it notices a wrong number."""
import json, os, sys, fnmatch

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, "pac-data.json")))
M = D["meta"]
PLANT = "--plant" in sys.argv
ORDER = ["required_tags", "no_public_s3", "no_prod_db_delete"]


def glob(pat, s):
    # StringLike: * any run, ? one character. fnmatch also treats [ ] specially; none occur in the data.
    return fnmatch.fnmatchcase(s, pat)


def sub_admits(op, pat, sub):
    return glob(pat, sub) if op == "StringLike" else pat == sub


def writes(rc):
    a = rc["change"]["actions"]
    return "create" in a or "update" in a


def deletes(rc, fault):
    a = rc["change"]["actions"]
    if fault == "lastaction":
        return a[-1] == "delete"
    return "delete" in a


def eval_rule(pid, plan, fault):
    P = D["policies"][pid]
    out = []
    for rc in plan["resource_changes"]:
        if pid == "required_tags":
            if rc["type"] not in P["types"] or not writes(rc):
                continue
            tags = (rc["change"]["after"] or {}).get("tags") or {}
            if [k for k in P["keys"] if not tags.get(k)]:
                out.append(rc["address"])
        elif pid == "no_public_s3":
            if rc["type"] != "aws_s3_bucket_public_access_block" or not writes(rc):
                continue
            if [f for f in P["flags"] if rc["change"]["after"].get(f) is not True]:
                out.append(rc["address"])
        elif pid == "no_prod_db_delete":
            if rc["type"] in P["types"] and deletes(rc, fault):
                out.append(rc["address"])
    return out


def group_for(env):
    return [k for k in sorted(D["groups"]) if D["groups"][k]["environment"] == env][-1]


def evaluate(pid, mode="normal", fault=None):
    plan = D["plans"][pid]
    ws = D["workspaces"][plan["workspace"]]
    g = D["groups"][group_for(ws["environment"])]
    checks = []
    for rid in ORDER:
        if rid not in g["levels"]:
            continue
        level = "advisory" if mode == "advisory" else g["levels"][rid]
        checks.append((rid, level, eval_rule(rid, plan, fault)))
    hard = any(d and lv == "hard-mandatory" for _, lv, d in checks)
    soft = any(d and lv == "soft-mandatory" for _, lv, d in checks)
    if hard:
        verdict, status = "blocked", "errored"
    elif soft:
        verdict, status = "needs override", "policy_override"
    elif ws["auto_apply"]:
        verdict, status = "applies", "applied"
    else:
        verdict, status = "waits for approval", "planned"
    return {"should": plan["should"], "verdict": verdict, "status": status,
            "dry": "fails the merge request" if (hard or soft) else "passes",
            "warnings": sum(1 for _, lv, d in checks if d and lv == "advisory"),
            "fails": [f"{rid}@{lv}:{'|'.join(d)}" for rid, lv, d in checks if d],
            "stopped": verdict in ("blocked", "needs override"),
            "reaches": verdict in ("applies", "waits for approval")}


def summary(mode="normal", fault=None):
    rows = {pid: evaluate(pid, mode, fault) for pid in D["ladder"]}
    stop = [p for p in D["ladder"] if rows[p]["should"] == "stop"]
    go = [p for p in D["ladder"] if rows[p]["should"] == "proceed"]
    return {"stopped": sum(rows[p]["stopped"] for p in stop), "stopTotal": len(stop),
            "proceeded": sum(not rows[p]["stopped"] for p in go), "goTotal": len(go),
            "through": [p for p in stop if rows[p]["reaches"]],
            "warnings": sum(r["warnings"] for r in rows.values())}


def cred(trust):
    T = D["trust"][trust]
    admits, intr = [], []
    for tk in D["tokens"]:
        for role in sorted(T):
            if not sub_admits(T[role][0], T[role][1], tk["sub"]):
                continue
            own = None
            if tk["ours"]:
                w = tk["sub"].split(":workspace:")[1]
                own = D["workspaces"].get(w, {}).get("role")
            admits.append(1)
            if own != role:
                intr.append(tk["who"] + "->" + role.split("/")[1])
    return {"admits": len(admits), "intruders": intr}


def resolve(c):
    val = frm = None
    for s in D["vars"]["scopes"]:
        v = c.get(s)
        if not v:
            continue
        if v[1]:
            return f"{v[0]}@{s}"
        val, frm = v[0], s
    return f"{val}@{frm}"


fault = "lastaction" if PLANT else None
c = {"ladder": {}, "cred": {}, "subTries": [], "vars": {}}
for pid in D["ladder"]:
    r = evaluate(pid, fault=fault)
    c["ladder"][pid] = {k: r[k] for k in ("verdict", "status", "dry", "warnings", "fails")}
for m in ("normal", "advisory"):
    c[m] = summary(m, fault)
for t in ("pinned", "wildcard"):
    c["cred"][t] = cred(t)
for op, pat in D["subTries"]:
    c["subTries"].append([tk["who"] for tk in D["tokens"] if sub_admits(op, pat, tk["sub"])])
for v in D["vars"]["cases"]:
    c["vars"][v["key"]] = resolve(v)
c["faultRds"] = evaluate("rds", fault="lastaction")["verdict"]
s = summary(fault=None)
c["selfTest"] = s["stopped"] == s["stopTotal"] and s["proceeded"] == s["goTotal"] and not cred("pinned")["intruders"]
sp = summary(fault="lastaction")
c["plantedDetected"] = not (sp["stopped"] == sp["stopTotal"] and sp["proceeded"] == sp["goTotal"])
print(json.dumps(c, indent=1))
