// Runs the browser engine in node and prints canon() as JSON.  node materials/pac-node.js [--plant]
const fs = require("fs"), path = require("path"), vm = require("vm");
const ctx = { window: {}, console };
vm.createContext(ctx);
for (const f of ["pac-sample.js", "pac-live.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "assets", f), "utf8"), ctx);
const E = ctx.window.PAC_ENGINE;
const c = E.canon();
c.selfTest = E.selfTest(null).pass;
c.plantedDetected = !E.selfTest("lastaction").pass;
console.log(JSON.stringify(c, null, 1));
