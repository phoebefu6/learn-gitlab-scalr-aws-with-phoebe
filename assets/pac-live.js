/* pac-live.js - the policy gate bench for learn-gitlab-scalr-aws-with-phoebe.
   The engine is real: every verdict is computed in the browser from the plans in pac-sample.js.
   It evaluates three policy rules over each plan's resource_changes (the same rules as the page's
   Rego), applies the enforcement level each policy group gives them (hard-mandatory, soft-mandatory,
   advisory), decides the run outcome, and checks the workspace's AWS credential path (does the role's
   trust policy admit this workspace's OIDC sub claim). The plans, workspaces and roles are the
   CONSTRUCTED Ironbark Freight example. materials/pac_reference.py reproduces canon() and
   materials/compare-ladder.py checks the two by value. */
(function () {
  "use strict";
  var D = window.PAC_DATA, M = D.meta;

  function keys(o) { return Object.keys(o).sort(); }
  function has(list, x) { return list.indexOf(x) !== -1; }

  /* StringLike: * is any run of characters, ? is exactly one. StringEquals: exact. */
  function glob(pat, s) {
    var p = 0, i = 0, star = -1, mark = 0;
    while (i < s.length) {
      if (p < pat.length && (pat.charAt(p) === "?" || pat.charAt(p) === s.charAt(i))) { p++; i++; }
      else if (p < pat.length && pat.charAt(p) === "*") { star = p; mark = i; p++; }
      else if (star !== -1) { p = star + 1; mark++; i = mark; }
      else return false;
    }
    while (p < pat.length && pat.charAt(p) === "*") p++;
    return p === pat.length;
  }
  function subAdmits(op, pattern, sub) { return op === "StringLike" ? glob(pattern, sub) : pattern === sub; }

  /* ---------- the three rules (post-plan, over tfplan.resource_changes) ---------- */
  function writes(rc) { var a = rc.change.actions; return has(a, "create") || has(a, "update"); }
  function deletes(rc, fault) {
    var a = rc.change.actions;
    if (fault === "lastaction") return a[a.length - 1] === "delete";
    return has(a, "delete");
  }
  function evalRule(id, plan, fault) {
    var P = D.policies[id], out = [];
    plan.resource_changes.forEach(function (rc) {
      if (id === "required_tags") {
        if (!has(P.types, rc.type) || !writes(rc)) return;
        var tags = (rc.change.after && rc.change.after.tags) || {};
        var miss = P.keys.filter(function (k) { return !tags[k]; });
        if (miss.length) out.push({ address: rc.address, msg: rc.address + " is missing tag " + miss.join(", ") });
      } else if (id === "no_public_s3") {
        if (rc.type !== "aws_s3_bucket_public_access_block" || !writes(rc)) return;
        var off = P.flags.filter(function (f) { return rc.change.after[f] !== true; });
        if (off.length) out.push({ address: rc.address, msg: rc.address + " sets " + off.join(" and ") + " to false" });
      } else if (id === "no_prod_db_delete") {
        if (!has(P.types, rc.type) || !deletes(rc, fault)) return;
        out.push({ address: rc.address, msg: rc.address + " will be deleted (actions: " + rc.change.actions.join(", ") + ")" });
      }
    });
    return out;
  }

  var ORDER = ["required_tags", "no_public_s3", "no_prod_db_delete"];
  function groupFor(env) { var g = null; keys(D.groups).forEach(function (k) { if (D.groups[k].environment === env) g = k; }); return g; }

  /* opts: { mode: "normal" | "advisory", trust: "pinned" | "wildcard", fault: null | "lastaction" } */
  function evaluate(planId, opts) {
    opts = opts || {};
    var plan = D.plans[planId], ws = D.workspaces[plan.workspace], gname = groupFor(ws.environment), group = D.groups[gname];
    var checks = ORDER.filter(function (id) { return group.levels[id]; }).map(function (id) {
      var level = opts.mode === "advisory" ? "advisory" : group.levels[id];
      var denies = evalRule(id, plan, opts.fault);
      return { policy: id, title: D.policies[id].title, level: level, pass: denies.length === 0, denies: denies };
    });
    var hard = checks.some(function (c) { return !c.pass && c.level === "hard-mandatory"; });
    var soft = checks.some(function (c) { return !c.pass && c.level === "soft-mandatory"; });
    var warn = checks.filter(function (c) { return !c.pass && c.level === "advisory"; }).length;
    var verdict, status, who;
    if (hard) { verdict = "blocked"; status = "errored"; who = "The author changes the code. A hard-mandatory failure has no override."; }
    else if (soft) { verdict = "needs override"; status = "policy_override"; who = "Someone holding policy-checks:override approves or denies the run."; }
    else if (ws.auto_apply) { verdict = "applies"; status = "applied"; who = "Nobody: auto-apply is on, so the run goes straight from plan to apply."; }
    else { verdict = "waits for approval"; status = "planned"; who = "Someone holding runs:apply approves the apply."; }
    var dry = (hard || soft) ? "fails the merge request" : "passes";
    var role = ws.role, cond = D.trust[opts.trust || "pinned"][role];
    var sub = "account:" + M.account + ":environment:" + ws.environment + ":workspace:" + plan.workspace;
    return {
      id: planId, label: plan.label, workspace: plan.workspace, environment: ws.environment, group: gname,
      should: plan.should, checks: checks, verdict: verdict, status: status, who: who, dry: dry, warnings: warn,
      reaches: verdict === "applies" || verdict === "waits for approval",
      stopped: verdict === "blocked" || verdict === "needs override",
      role: role, sub: sub, credOk: subAdmits(cond[0], cond[1], sub)
    };
  }

  function summary(opts) {
    var rows = D.ladder.map(function (id) { return evaluate(id, opts); });
    var mustStop = rows.filter(function (r) { return r.should === "stop"; });
    var mustGo = rows.filter(function (r) { return r.should === "proceed"; });
    return {
      rows: rows,
      stopped: mustStop.filter(function (r) { return r.stopped; }).length, stopTotal: mustStop.length,
      proceeded: mustGo.filter(function (r) { return !r.stopped; }).length, goTotal: mustGo.length,
      through: mustStop.filter(function (r) { return r.reaches; }).map(function (r) { return r.id; }),
      warnings: rows.reduce(function (a, r) { return a + r.warnings; }, 0)
    };
  }

  /* who can assume what: every token against every role's trust condition */
  function credMatrix(trust) {
    var T = D.trust[trust], out = [];
    D.tokens.forEach(function (tk) {
      keys(T).forEach(function (role) {
        if (!subAdmits(T[role][0], T[role][1], tk.sub)) return;
        var own = null;
        keys(D.workspaces).forEach(function (w) { if (tk.ours && tk.sub.split(":workspace:")[1] === w) own = D.workspaces[w].role; });
        out.push({ who: tk.who, sub: tk.sub, role: role, intended: own === role });
      });
    });
    return { admits: out, intruders: out.filter(function (a) { return !a.intended; }) };
  }
  function subTry(op, pattern) {
    return D.tokens.map(function (tk) { return { who: tk.who, sub: tk.sub, ours: tk.ours, admitted: subAdmits(op, pattern, tk.sub) }; });
  }

  /* variables: narrower overrides broader, unless a broader one is marked final */
  function resolveVar(c) {
    var val = null, from = null;
    for (var i = 0; i < D.vars.scopes.length; i++) {
      var s = D.vars.scopes[i], v = c[s];
      if (!v) continue;
      if (v[1]) return { value: v[0], from: s, final: true };
      val = v[0]; from = s;
    }
    return { value: val, from: from, final: false };
  }

  function canon() {
    var c = { ladder: {}, normal: null, advisory: null, cred: {}, subTries: [], vars: {}, faultRds: null };
    D.ladder.forEach(function (id) {
      var r = evaluate(id, {});
      c.ladder[id] = { verdict: r.verdict, status: r.status, dry: r.dry, warnings: r.warnings,
        fails: r.checks.filter(function (k) { return !k.pass; }).map(function (k) { return k.policy + "@" + k.level + ":" + k.denies.map(function (d) { return d.address; }).join("|"); }) };
    });
    ["normal", "advisory"].forEach(function (m) {
      var s = summary({ mode: m });
      c[m] = { stopped: s.stopped, stopTotal: s.stopTotal, proceeded: s.proceeded, goTotal: s.goTotal, through: s.through, warnings: s.warnings };
    });
    ["pinned", "wildcard"].forEach(function (t) {
      var m = credMatrix(t);
      c.cred[t] = { admits: m.admits.length, intruders: m.intruders.map(function (a) { return a.who + "->" + a.role.split("/")[1]; }) };
    });
    D.subTries.forEach(function (p) { c.subTries.push(subTry(p[0], p[1]).filter(function (x) { return x.admitted; }).map(function (x) { return x.who; })); });
    D.vars.cases.forEach(function (v) { var r = resolveVar(v); c.vars[v.key] = r.value + "@" + r.from; });
    c.faultRds = evaluate("rds", { fault: "lastaction" }).verdict;
    return c;
  }

  /* property: in normal mode every must-stop plan stops, every must-proceed plan proceeds, and the
     pinned trust admits no workspace into a role that is not its own. */
  function selfTest(fault) {
    var s = summary({ fault: fault }), fails = [];
    s.rows.forEach(function (r) {
      if (r.should === "stop" && !r.stopped) fails.push(r.id + " should stop");
      if (r.should === "proceed" && r.stopped) fails.push(r.id + " should proceed");
    });
    if (credMatrix("pinned").intruders.length) fails.push("pinned trust admits an intruder");
    return { pass: fails.length === 0, fails: fails };
  }

  var ENGINE = { glob: glob, subAdmits: subAdmits, evalRule: evalRule, evaluate: evaluate, summary: summary, credMatrix: credMatrix, subTry: subTry, resolveVar: resolveVar, canon: canon, selfTest: selfTest };
  window.PAC_ENGINE = ENGINE;
  if (typeof module !== "undefined" && module.exports) module.exports = ENGINE;

  /* ---------- widgets ---------- */
  if (typeof document === "undefined" || !document.createElement) return;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function rail(root, extra) { root.appendChild(el("p", "pac-rail", M.case + ". The plans, workspaces and roles are invented; the checks are computed live in your browser. " + extra)); }
  function btn(label, cls, on) { var b = el("button", "pac-preset" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", on); return b; }
  function roleName(arn) { return arn.split("/")[1]; }
  var WHY = {
    clean: "A tag update on an existing bucket. Every check passes, and prod's workspace has auto-apply off, so the run stops at the apply approval and waits for a named person.",
    tags: "The new bucket has no cost_centre tag. In prod that rule is soft-mandatory: the run pauses in policy_override until someone with the override permission says yes or no. On the merge request the same plan fails outright, because a plan-only run treats soft-mandatory as hard.",
    "public": "The public access block is switched off on two of its four settings. No public S3 is hard-mandatory in both environments: the run errors and nobody can wave it through. The fix is in the code.",
    rds: "The plan reads like a rename. Its actions are delete, then create: Terraform will destroy the orders database and build a new, empty one. The prod group blocks any delete of a database.",
    rdsdev: "The same commit, planned in dev. Dev's group does not carry the database rule, its tag rule is advisory, and dev has auto-apply on, so it applies straight away. Same plan, different environment, different answer: that is what linking groups to environments is for."
  };

  function checkList(r) {
    var ol = el("ol", "pac-path");
    r.checks.forEach(function (c) {
      var li = el("li", c.pass ? "" : (c.level === "advisory" ? "pac-leg" : "pac-stop"));
      li.appendChild(el("b", null, c.title + " (" + c.level + ")"));
      li.appendChild(el("span", null, c.pass ? " pass" : " fail: " + c.denies.map(function (d) { return d.msg; }).join("; ") + (c.level === "advisory" ? " (warning only)" : "")));
      ol.appendChild(li);
    });
    ol.appendChild(el("li", r.stopped ? "pac-stop" : "pac-ok", "Run outcome: " + r.verdict + ". " + r.who));
    return ol;
  }

  function mountFull(root) {
    var state = { rung: root.getAttribute("data-rung") || "clean", mode: "normal", trust: "pinned", open: null };
    root.innerHTML = "";
    root.appendChild(el("h4", "pac-head", "The policy gate bench · Ironbark Freight's deploy path (constructed)"));
    rail(root, "Rules and enforcement levels follow Scalr's documented OPA behaviour, read " + M.read + ". The plans are in Terraform's JSON plan shape.");
    var presets = el("div", "pac-presets");
    D.ladder.forEach(function (id, i) { var b = btn((i + 1) + " · " + D.plans[id].label, "", function () { api.setRung(id); }); b.setAttribute("data-rung", id); presets.appendChild(b); });
    var sc = btn("Scorecard", "", function () { api.setRung("scorecard"); }); sc.setAttribute("data-rung", "scorecard"); presets.appendChild(sc);
    root.appendChild(presets);
    var traps = el("div", "pac-presets");
    var adv = btn("Make every policy advisory", "pac-trap", function () { api.setMode(state.mode === "advisory" ? "normal" : "advisory"); });
    var wild = btn("Wildcard the prod role's OIDC subject", "pac-trap", function () { api.setTrust(state.trust === "wildcard" ? "pinned" : "wildcard"); });
    traps.appendChild(adv); traps.appendChild(wild);
    root.appendChild(traps);
    root.appendChild(el("p", "pac-note", "Rungs 1 to 5 run one plan each through Ironbark's policy groups. The dashed buttons change the whole gate: one downgrades every policy to advisory \"to unblock the team\", one widens the prod role's trust policy. Click either again to undo it."));
    var headline = el("div", "pac-headline"), why = el("p", "pac-why"), tw = el("div", "pac-tablewrap"), detail = el("div", "pac-detail"), cred = el("div", "pac-detail"), foot = el("p", "pac-foot");
    [headline, why, tw, detail, cred, foot].forEach(function (x) { root.appendChild(x); });

    function credPanel() {
      cred.innerHTML = "";
      var m = credMatrix(state.trust);
      cred.appendChild(el("p", "pac-dt", "Credential check: which Scalr workspaces can assume which AWS role (trust policy " + (state.trust === "pinned" ? "pinned to one subject per role" : "with a wildcard on the prod role") + ")"));
      var ul = el("ul", "pac-list");
      m.admits.forEach(function (a) {
        var li = el("li", a.intended ? "" : "pac-in");
        li.textContent = a.who + " can assume " + roleName(a.role) + (a.intended ? " (its own role)" : " (NOT its own role)");
        ul.appendChild(li);
      });
      cred.appendChild(ul);
      if (m.intruders.length) {
        cred.appendChild(el("p", "pac-alert", "Got in: " + m.intruders.map(function (a) { return a.who + " can assume " + roleName(a.role); }).join("; ") + ". dev-lake has auto-apply on and advisory tags; with this trust policy its code can ask for prod credentials."));
      }
    }
    function scorecard() {
      headline.innerHTML = ""; detail.innerHTML = "";
      headline.appendChild(el("div", "pac-big", "Every rung, both gates, side by side"));
      why.textContent = "The same five plans under the gate as designed and under the gate with every policy downgraded to advisory. The advisory column is what \"unblocking the team\" buys: every plan proceeds, including the three that should not.";
      tw.innerHTML = "";
      var n = summary({ mode: "normal" }), a = summary({ mode: "advisory" });
      var t = el("table", "clean pac-table"), hr = el("tr");
      ["Plan (constructed)", "Workspace", "Should", "Gate as designed", "Every policy advisory", "On the merge request"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
      t.appendChild(hr);
      n.rows.forEach(function (r, i) {
        var ar = a.rows[i], tr = el("tr");
        tr.appendChild(el("td", "pac-q", (i + 1) + " · " + r.label));
        tr.appendChild(el("td", "pac-id", r.workspace));
        tr.appendChild(el("td", "pac-id", r.should === "stop" ? "be stopped" : "proceed"));
        tr.appendChild(el("td", "pac-verdict " + ((r.should === "stop") === r.stopped ? "pac-good" : "pac-bad"), r.verdict));
        tr.appendChild(el("td", "pac-verdict " + ((ar.should === "stop") === ar.stopped ? "pac-good" : "pac-bad"), ar.verdict));
        tr.appendChild(el("td", "pac-id", r.dry));
        t.appendChild(tr);
      });
      tw.appendChild(t);
      var two = el("div", "pac-two");
      two.appendChild(el("span", "pac-stat", "As designed: " + n.stopped + " of " + n.stopTotal + " must-stop plans stopped, " + n.proceeded + " of " + n.goTotal + " good plans proceed"));
      two.appendChild(el("span", "pac-stat is-bad", "All advisory: " + a.stopped + " of " + a.stopTotal + " stopped, " + a.through.length + " bad plans pass the gate"));
      headline.appendChild(two);
    }
    function render() {
      [].forEach.call(presets.children, function (b) { b.classList.toggle("is-on", b.getAttribute("data-rung") === state.rung); });
      adv.classList.toggle("is-on", state.mode === "advisory");
      wild.classList.toggle("is-on", state.trust === "wildcard");
      credPanel();
      if (state.rung === "scorecard") { scorecard(); footer(); return; }
      var r = evaluate(state.rung, { mode: state.mode, trust: state.trust }), s = summary({ mode: state.mode });
      headline.innerHTML = "";
      var big = el("div", "pac-big");
      big.appendChild(el("b", null, r.verdict));
      big.appendChild(el("span", null, r.label + " · workspace " + r.workspace + " · policy group " + r.group));
      headline.appendChild(big);
      var two = el("div", "pac-two");
      function stat(txt, bad) { two.appendChild(el("span", "pac-stat" + (bad ? " is-bad" : ""), txt)); }
      stat("Run status: " + r.status, false);
      stat("On the merge request: " + r.dry, false);
      stat(s.stopped + " of " + s.stopTotal + " must-stop plans stopped across the ladder", s.stopped < s.stopTotal);
      stat("Credentials: " + (r.credOk ? "the " + roleName(r.role) + " role admits this workspace" : "refused"), !r.credOk);
      headline.appendChild(two);
      if (state.mode === "advisory" && s.through.length) headline.appendChild(el("p", "pac-alert", "Passed the policy check with every policy advisory: " + s.through.map(function (id) { return D.plans[id].label; }).join("; ") + ". " + s.warnings + " warnings were printed; the only thing left between these plans and AWS is an approver reading the plan."));
      why.textContent = (state.mode === "advisory" ? "Every policy is advisory now, so failures print a warning and the run carries on. " : "") + WHY[state.rung];
      tw.innerHTML = "";
      var t = el("table", "clean pac-table"), hr = el("tr");
      ["Address", "Type", "Actions"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
      t.appendChild(hr);
      D.plans[state.rung].resource_changes.forEach(function (rc) {
        var tr = el("tr");
        tr.appendChild(el("td", "pac-q", rc.address));
        tr.appendChild(el("td", "pac-id", rc.type));
        tr.appendChild(el("td", "pac-id" + (has(rc.change.actions, "delete") ? " pac-bad" : ""), "[" + rc.change.actions.map(function (x) { return "\"" + x + "\""; }).join(", ") + "]"));
        t.appendChild(tr);
      });
      tw.appendChild(t);
      detail.innerHTML = "";
      detail.appendChild(el("p", "pac-dt", "Policy check, rule by rule: " + r.label));
      detail.appendChild(checkList(r));
      footer();
    }
    function footer() {
      var st = selfTest(null), planted = selfTest("lastaction");
      foot.textContent = "Engine self-test: " + (st.pass ? "pass" : "FAIL") + "; planted fault (a database rule that reads only the last action) detected: " + (planted.pass ? "no" : "yes") + ". Run statuses are Scalr's API names.";
    }
    var api = {
      setRung: function (id) { state.rung = id; render(); },
      setMode: function (m) { state.mode = m; render(); },
      setTrust: function (t) { state.trust = t; render(); },
      state: function () { return { rung: state.rung, mode: state.mode, trust: state.trust }; },
      canon: canon
    };
    render();
    return api;
  }

  /* session 1: place each moment of a risky change on the stage that should have caught it */
  function mountPlace(root) {
    var picks = {};
    root.appendChild(el("h4", "pac-head", "Where should this have been stopped? (constructed)"));
    rail(root, "For each moment in Ironbark's bad Tuesday, choose the stage of the deploy path that owns it.");
    var list = el("div", "pac-place"), score = el("p", "pac-fired");
    D.moments.forEach(function (m, i) {
      var row = el("div", "pac-prow");
      row.appendChild(el("span", "pac-pname", (i + 1) + " · " + m[0]));
      var btns = el("span", "pac-pbtns");
      D.stages.forEach(function (st) { btns.appendChild(btn(st, "", function () { picks[i] = st; render(); })); });
      row.appendChild(btns);
      row.appendChild(el("span", "pac-pres"));
      list.appendChild(row);
    });
    root.appendChild(list); root.appendChild(score);
    function render() {
      var right = 0, done = 0;
      [].forEach.call(list.children, function (row, i) {
        var want = D.moments[i][1], got = picks[i];
        [].forEach.call(row.children[1].children, function (b, k) { b.classList.toggle("is-on", D.stages[k] === got); });
        if (got) { done++; if (got === want) right++; }
        row.children[2].textContent = !got ? "" : got === want ? "yes: " + want : "not quite: this belongs to " + want;
        row.children[2].className = "pac-pres " + (!got ? "" : got === want ? "pac-good" : "pac-bad");
      });
      score.textContent = right + " of " + D.moments.length + " placed correctly" + (done < D.moments.length ? " (" + (D.moments.length - done) + " still to place)" : "");
    }
    render();
    return { pick: function (i, st) { picks[i] = st; render(); } };
  }

  /* session 2: resolve variables across account, environment and workspace scope */
  function mountVars(root) {
    root.appendChild(el("h4", "pac-head", "Which value does the run get? (constructed)"));
    rail(root, "The rule is Scalr's: a narrower scope overrides a broader one, unless the broader one is marked final.");
    var t = el("table", "clean pac-table"), hr = el("tr");
    ["Key", "Account", "Environment (prod)", "Workspace (prod-lake)", "Your guess", "The run gets"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
    t.appendChild(hr);
    function cell(v) { return v ? v[0] + (v[1] ? " (final)" : "") : "not set"; }
    var guesses = {};
    D.vars.cases.forEach(function (c, i) {
      var tr = el("tr"), r = resolveVar(c);
      tr.appendChild(el("td", "pac-q", c.key));
      D.vars.scopes.forEach(function (s) { tr.appendChild(el("td", "pac-id", cell(c[s]))); });
      var g = el("td", "pac-id"), out = el("td", "pac-id", "");
      D.vars.scopes.forEach(function (s) {
        if (!c[s]) return;
        g.appendChild(btn(s, "", function () { guesses[i] = s; [].forEach.call(g.children, function (b) { b.classList.toggle("is-on", b.textContent === s); }); out.textContent = r.value + " from " + r.from + (r.final ? " (final wins)" : "") + (s === r.from ? " · you were right" : " · not " + s); out.className = "pac-id " + (s === r.from ? "pac-good" : "pac-bad"); }));
      });
      tr.appendChild(g); tr.appendChild(out);
      t.appendChild(tr);
    });
    var tw = el("div", "pac-tablewrap"); tw.appendChild(t); root.appendChild(tw);
    return { resolve: function (i) { return resolveVar(D.vars.cases[i]); } };
  }

  /* session 4: try a sub condition against four real-shaped tokens */
  function mountSub(root) {
    root.appendChild(el("h4", "pac-head", "Which workspaces does this trust condition let in? (constructed)"));
    rail(root, "Four tokens: Ironbark's three workspaces, and one workspace in another Scalr account. The issuer https://scalr.io is shared by every Scalr customer.");
    var op = el("select", "pac-select"); ["StringEquals", "StringLike"].forEach(function (o) { var x = el("option", null, o); x.value = o; op.appendChild(x); });
    var inp = el("input", "pac-input"); inp.type = "text"; inp.value = D.subTries[0][1]; inp.setAttribute("aria-label", "scalr.io:sub condition value");
    var presets = el("div", "pac-presets");
    D.subTries.forEach(function (p, i) { presets.appendChild(btn("Try " + (i + 1), i >= 3 ? "pac-trap" : "", function () { op.value = p[0]; inp.value = p[1]; render(); })); });
    root.appendChild(presets);
    root.appendChild(el("p", "pac-note", "Condition operator, then the value for scalr.io:sub"));
    root.appendChild(op); root.appendChild(inp);
    var out = el("div", "pac-tryout"); root.appendChild(out);
    op.addEventListener("change", render); inp.addEventListener("input", render);
    function render() {
      out.innerHTML = "";
      var res = subTry(op.value, inp.value.trim()), n = res.filter(function (x) { return x.admitted; }).length;
      out.appendChild(el("p", "pac-fired", n + " of " + res.length + " tokens admitted to ironbark-scalr-prod"));
      var ul = el("ul", "pac-list");
      res.forEach(function (x) { var li = el("li", x.admitted && x.who !== "Ironbark prod-lake" ? "pac-in" : ""); li.textContent = (x.admitted ? "admitted: " : "refused: ") + x.who + " · " + x.sub; ul.appendChild(li); });
      out.appendChild(ul);
      if (res.some(function (x) { return x.admitted && !x.ours; })) out.appendChild(el("p", "pac-alert", "A workspace in someone else's Scalr account can assume this role."));
    }
    render();
    return { set: function (o, v) { op.value = o; inp.value = v; render(); }, result: function () { return subTry(op.value, inp.value.trim()); } };
  }

  /* session 5: predict each plan's run outcome before the engine says */
  function mountPredict(root) {
    var OUT = ["applies", "waits for approval", "needs override", "blocked"];
    root.appendChild(el("h4", "pac-head", "Predict the run outcome, then check (constructed)"));
    rail(root, "Five plans, Ironbark's two policy groups. Choose an outcome; the engine evaluates the three rules and the enforcement levels.");
    var list = el("div", "pac-place"), score = el("p", "pac-fired"), picks = {};
    D.ladder.forEach(function (id, i) {
      var r = evaluate(id, {}), row = el("div", "pac-prow");
      row.appendChild(el("span", "pac-pname", (i + 1) + " · " + r.label + " (" + r.workspace + ")"));
      var btns = el("span", "pac-pbtns");
      OUT.forEach(function (o) { btns.appendChild(btn(o, "", function () { picks[id] = o; render(); })); });
      row.appendChild(btns); row.appendChild(el("span", "pac-pres"));
      list.appendChild(row);
    });
    root.appendChild(list); root.appendChild(score);
    function render() {
      var right = 0, done = 0;
      [].forEach.call(list.children, function (row, i) {
        var id = D.ladder[i], r = evaluate(id, {}), got = picks[id];
        [].forEach.call(row.children[1].children, function (b, k) { b.classList.toggle("is-on", OUT[k] === got); });
        if (got) { done++; if (got === r.verdict) right++; }
        var failed = r.checks.filter(function (c) { return !c.pass; }).map(function (c) { return c.title + " (" + c.level + ")"; });
        row.children[2].textContent = !got ? "" : (got === r.verdict ? "yes: " : "no, it " + r.verdict + ": ") + (failed.length ? "failed " + failed.join(", ") : "every rule passes");
        row.children[2].className = "pac-pres " + (!got ? "" : got === r.verdict ? "pac-good" : "pac-bad");
      });
      score.textContent = right + " of " + D.ladder.length + " predicted correctly" + (done < D.ladder.length ? " (" + (D.ladder.length - done) + " still to predict)" : "");
    }
    render();
    return { pick: function (id, o) { picks[id] = o; render(); } };
  }

  var MODES = { full: mountFull, place: mountPlace, vars: mountVars, sub: mountSub, predict: mountPredict };
  window.PAC_BENCH = null;
  [].forEach.call(document.querySelectorAll(".pac-bench"), function (root) {
    var api = (MODES[root.getAttribute("data-mode")] || mountFull)(root);
    root.pac = api;
    if ((root.getAttribute("data-mode") || "full") === "full") window.PAC_BENCH = api;
  });
})();
