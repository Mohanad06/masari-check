const D = MASARI_DATA, L = MasariLogic;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const typeAr = (t) => D.types[t];
const answers = {};
let idx = 0, current = null, previous = null;
const fb = { fit: "", better: "", choice: "" };
const FIT = ["هو بالظبط", "قريب منه", "بعيد شوية", "مسار تاني كان أحسن"];
const PATHS = ["مسار الطب وعلوم الحياة", "مسار الهندسة وعلوم الحاسب", "مسار الأعمال", "مسار الآداب والفنون"];
let topPath = "";

function show(id) { ["intro", "quiz", "result"].forEach((s) => ($(s).hidden = s !== id)); window.scrollTo(0, 0); }

function renderQ() {
  const item = D.items[idx];
  $("count").textContent = `سؤال ${idx + 1} من ${D.items.length}`;
  $("bar").style.width = (idx / D.items.length) * 100 + "%";
  $("q").textContent = `${idx + 1}. تحب إنك ${item.ar}`;
  const box = $("choices"); box.replaceChildren();
  Object.entries(D.scale).forEach(([val, label]) => {
    const lab = el("label", "choice" + (answers[item.id] === Number(val) ? " on" : ""));
    const inp = el("input"); inp.type = "radio"; inp.name = item.id; inp.value = val;
    inp.checked = answers[item.id] === Number(val);
    inp.onchange = () => { answers[item.id] = Number(val); renderQ(); setTimeout(next, 180); };
    lab.append(inp, el("span", "dot"), el("span", "", label));
    box.append(lab);
  });
  $("prev").disabled = idx === 0;
  $("next").disabled = answers[item.id] === undefined;
  $("next").textContent = idx === D.items.length - 1 ? "شوف النتيجة" : "اللي بعده";
}
function next() {
  if (answers[D.items[idx].id] === undefined) return;
  if (idx < D.items.length - 1) { idx++; renderQ(); $("q").focus(); } else finish();
}

function row(name, pct, cls, extra) {
  const r = el("div", "row " + (cls || ""));
  const t = el("div", "t"); const b = el("b", "", name);
  if (extra) b.append(el("em", "delta", extra));
  if (!/nopct/.test(cls || "")) t.append(b, el("span", "", pct + "%")); else t.append(b);
  const tr = el("div", "track"); const i = el("i"); i.style.width = pct + "%"; tr.append(i);
  r.append(t, tr); return r;
}

function finish() {
  previous = current;
  const s = L.score(D, answers), g = L.suggest(D, s.ranking);
  current = { s, g, answers: { ...answers } };
  render();
  setupFeedback();
  $("undo").hidden = !previous;
  show("result");
}

function render() {
  const { s, g } = current;
  const head = $("r-head"); head.replaceChildren();
  const names = g.close ? g.nearest : [g.nearest[0]];
  head.append(el("p", "", names.length > 1 ? "المسارات المقترحة ليك (متقاربين):" : "المسار المقترح ليك:"), el("div", "big", names.join(" / ")));
  const rp = $("r-paths"); rp.replaceChildren();
  Object.entries(g.scores).sort((a, b) => b[1] - a[1]).forEach(([n, v], k) => {
    rp.append(row(n, Math.round(v * 100), (k === 0 ? "first " : "") + "nopct"));
  });
}

function pills(id, opts, key, onpick) {
  const box = $(id); box.replaceChildren();
  opts.forEach((o) => {
    const lab = el("label", "pill"); const inp = el("input"); inp.type = "radio"; inp.name = id; inp.value = o;
    inp.onchange = () => { fb[key] = o; box.querySelectorAll(".pill").forEach((p) => p.classList.toggle("on", p.firstChild.checked)); if (onpick) onpick(o); };
    lab.append(inp, el("span", "", o)); box.append(lab);
  });
}

function setupFeedback() {
  topPath = Object.entries(current.g.scores).sort((a, b) => b[1] - a[1])[0][0];
  fb.fit = fb.better = fb.choice = ""; pills("fb-choice", ["الطب وعلوم الحياة", "الهندسة وعلوم الحاسب", "الأعمال", "الآداب والفنون", "لسه مش عارف"], "choice");
  $("fb-q1").textContent = `المسار الأول عندنا هو «${topPath}». هو فعلاً اللي بتحبه أو عايز تدخله؟`;
  $("fb-better-box").hidden = true;
  pills("fb-fit", FIT, "fit", (o) => {
    $("fb-better-box").hidden = o !== FIT[3];
    if (o !== FIT[3]) fb.better = "";
  });
  pills("fb-better", PATHS.filter((p) => p !== topPath), "better");
  $("fb-status").textContent = ""; $("send").disabled = false;
}

const KEY = "masari_pending_v1";
const feedbackUrl = () => (typeof MASARI_CONFIG !== "undefined" && MASARI_CONFIG.FEEDBACK_URL) || "";
const readPending = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } };
const writePending = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* storage blocked: in-memory retries still run */ } };
let mem = [];            // same list kept in memory in case localStorage is unavailable
let flushing = false;

function addPending(item) { mem.push(item); const l = readPending(); l.push(item); writePending(l); }
function donePending(rid) { mem = mem.filter((x) => x.rid !== rid); writePending(readPending().filter((x) => x.rid !== rid)); }
function allPending() { const seen = new Set(), out = []; mem.concat(readPending()).forEach((x) => { if (!seen.has(x.rid)) { seen.add(x.rid); out.push(x); } }); return out; }

async function postOnce(body) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(feedbackUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body, keepalive: true, signal: ctl.signal });
    return (await r.text()).trim();
  } finally { clearTimeout(to); }
}

async function flush() {
  if (flushing || !feedbackUrl()) return;
  flushing = true;
  try {
    for (const item of allPending()) {
      for (let attempt = 0; attempt < 8; attempt++) {
        try {
          const t = await postOnce(item.body);
          if (t === "ok" || t === "bad") { donePending(item.rid); break; }
        } catch (e) { /* retry */ }
        await new Promise((r) => setTimeout(r, 800 + Math.random() * 1700 * (attempt + 1)));
      }
    }
  } finally { flushing = false; }
}

function beaconPending() {   // last chance when the tab is being closed: server ignores repeats of the same id
  if (!navigator.sendBeacon || !feedbackUrl()) return;
  allPending().forEach((item) => { try { navigator.sendBeacon(feedbackUrl(), new Blob([item.body], { type: "text/plain;charset=utf-8" })); } catch (e) { /* ignore */ } });
}

function sendFeedback() {
  const st = $("fb-status");
  if (!fb.fit && !fb.choice) { st.style.color = "#8a4b00"; st.textContent = "اختار إجابة واحدة على الأقل."; return; }
  const rid = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join("");
  const body = JSON.stringify({ v: 1, rid, a: D.items.map((i) => current.answers[i.id]), code: current.s.code, nearest: current.g.nearest.join(" / "), top: topPath, fit: fb.fit, better: fb.better, choice: fb.choice });
  $("send").disabled = true; st.style.color = ""; st.textContent = "شكرًا! وصلنا رأيك.";   // shown at once, saving happens silently
  addPending({ rid, body });
  flush();
}

document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") beaconPending(); else flush(); });
window.addEventListener("pagehide", beaconPending);
window.addEventListener("online", flush);
window.addEventListener("load", () => setTimeout(flush, 1500));

$("start").onclick = () => { idx = 0; show("quiz"); renderQ(); };
$("prev").onclick = () => { if (idx > 0) { idx--; renderQ(); } };
$("next").onclick = next;
$("edit").onclick = () => { idx = 0; show("quiz"); renderQ(); };
$("undo").onclick = () => { if (!previous) return; Object.keys(answers).forEach((k) => delete answers[k]); Object.assign(answers, previous.answers); current = previous; previous = null; render(); $("undo").hidden = true; };
$("send").onclick = sendFeedback;
pills("fb-choice", ["الطب وعلوم الحياة", "الهندسة وعلوم الحاسب", "الأعمال", "الآداب والفنون", "لسه مش عارف"], "choice");
