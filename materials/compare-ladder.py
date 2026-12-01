"""Compare the Python reference with the node engine BY VALUE.  python3 materials/compare-ladder.py [--plant]
Exit 0 when every value matches; exit 1 on any difference. --plant runs the Python side with a planted
fault and MUST exit 1, which proves the comparison can see a wrong number."""
import json, os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
args = ["python3", os.path.join(here, "pac_reference.py")] + (["--plant"] if "--plant" in sys.argv else [])
py = json.loads(subprocess.check_output(args))
nd = json.loads(subprocess.check_output(["node", os.path.join(here, "pac-node.js")]))
diffs = []
def walk(a, b, p):
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b: diffs.append(p + "/" + k + " missing on one side"); continue
            walk(a[k], b[k], p + "/" + k)
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b): diffs.append(f"{p} length {len(a)} vs {len(b)}"); return
        for i, (x, y) in enumerate(zip(a, b)): walk(x, y, f"{p}[{i}]")
    elif a != b:
        diffs.append(f"{p}: python {a!r} vs node {b!r}")
walk(py, nd, "")
for d in diffs: print("DIFF", d)
print("values compared; differences:", len(diffs))
sys.exit(1 if diffs else 0)
