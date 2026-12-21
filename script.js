/* QueueLess - front-end educational prototype */
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "queueless_demo_v1";
const credentials = {
  user: { username: "user", password: "user123", role: "user", name: "Queue user" },
  staff: { username: "staff", password: "staff123", role: "staff", name: "Service staff" },
  admin: { username: "admin", password: "admin123", role: "admin", name: "Administrator" }
};
let currentUser = null;
let toastTimer = null;
let data = loadData();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.tokens)) return saved;
  } catch (error) { console.warn("Could not read saved demo data", error); }
  return {
    nextNumber: 6,
    servingNumber: 2,
    tokens: [
      { id: "Q001", service: "General consultation", status: "completed", priority: "Standard", created: Date.now()-3600000, owner: "sample" },
      { id: "Q002", service: "Payments and accounts", status: "serving", priority: "Standard", created: Date.now()-1800000, owner: "sample" },
      { id: "Q003", service: "Student help desk", status: "waiting", priority: "Standard", created: Date.now()-900000, owner: "sample" },
      { id: "Q004", service: "Document verification", status: "waiting", priority: "Assistance requested", created: Date.now()-600000, owner: "sample" },
      { id: "Q005", service: "General consultation", status: "waiting", priority: "Standard", created: Date.now()-300000, owner: "sample" }
    ]
  };
}
function saveData() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch (error) { showToast("Browser storage is unavailable. Changes may not be saved."); }
}
function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2800);
}
function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
}
function activeTokens() { return data.tokens.filter(t => t.status === "waiting" || t.status === "serving"); }
function waitingTokens() { return data.tokens.filter(t => t.status === "waiting"); }
function getServing() { return data.tokens.find(t => t.status === "serving"); }
function estimateWait(position) { return Math.max(0, position) * 7; } // sample assumption: 7 minutes per token

$("loginBtn").addEventListener("click", login);
$("password").addEventListener("keydown", e => { if (e.key === "Enter") login(); });
function login() {
  const portal = $("portalSelect").value;
  const username = $("username").value.trim();
  const password = $("password").value;
  const account = credentials[portal];
  if (username !== account.username || password !== account.password) {
    showToast("Login details do not match this portal. Check the demo credentials.");
    return;
  }
  currentUser = account;
  $("loginScreen").hidden = true;
  $("appScreen").hidden = false;
  $("logoutBtn").hidden = false;
  $("welcomeTitle").textContent = `Welcome, ${account.name} 👋`;
  $("welcomeSubtitle").textContent = portal === "user" ? "Book a token and keep track of your place." : portal === "staff" ? "Keep the service queue moving smoothly." : "Monitor the QueueLess demo at a glance.";
  $("portalEyebrow").textContent = `${portal.toUpperCase()} PORTAL`;
  $("manageNav").hidden = portal === "user";
  $("insightsNav").hidden = portal === "user";
  document.querySelector('[data-view="overview"]').click();
  renderAll();
}
$("logoutBtn").addEventListener("click", () => {
  currentUser = null;
  $("appScreen").hidden = true;
  $("loginScreen").hidden = false;
  $("logoutBtn").hidden = true;
  $("password").value = "";
  showToast("You have logged out.");
});
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll("[data-goto]").forEach(button => button.addEventListener("click", () => showView(button.dataset.goto)));
function showView(view) {
  ["overview","queue","insights","manage"].forEach(name => {
    $(name+"View").hidden = name !== view;
    const nav = document.querySelector(`[data-view="${name}"]`);
    if (nav) nav.classList.toggle("active", name === view);
  });
  if (view === "insights") renderInsights();
  if (view === "manage") renderManage();
}
$("bookTokenBtn").addEventListener("click", () => {
  const service = $("serviceSelect").value;
  const priority = $("prioritySelect").value;
  const id = "Q" + String(data.nextNumber++).padStart(3,"0");
  data.tokens.push({ id, service, status:"waiting", priority, created:Date.now(), owner:currentUser.username });
  saveData(); renderAll();
  showToast(`Token ${id} created successfully.`);
});
$("refreshBtn").addEventListener("click", () => { renderAll(); showToast("Queue board refreshed."); });
$("callNextBtn").addEventListener("click", callNext);
$("completeBtn").addEventListener("click", completeCurrent);

function callNext() {
  const current = getServing();
  if (current) { showToast(`Complete ${current.id} before calling another token.`); return; }
  const next = waitingTokens()[0];
  if (!next) { showToast("There are no waiting tokens."); return; }
  next.status = "serving";
  saveData(); renderAll(); showToast(`${next.id} is now being served.`);
}
function completeCurrent() {
  const current = getServing();
  if (!current) { showToast("There is no token currently being served."); return; }
  current.status = "completed";
  saveData(); renderAll(); showToast(`${current.id} marked as completed.`);
}
function updateTokenStatus(id, status) {
  const token = data.tokens.find(t => t.id === id);
  if (!token) return;
  if (status === "serving" && getServing()) { showToast("Complete the current token first."); return; }
  token.status = status;
  saveData(); renderAll(); showToast(`${id} updated to ${status}.`);
}
function renderAll() {
  renderMetrics(); renderQueue(); renderRecent(); renderServing(); renderManage();
  if (!$("insightsView").hidden) renderInsights();
}
function renderMetrics() {
  const total = data.tokens.length;
  const waiting = waitingTokens().length;
  const completed = data.tokens.filter(t=>t.status==="completed").length;
  const serving = getServing() ? 1 : 0;
  const metrics = [
    ["Total tokens",total,"All tokens in this demo","▣"],
    ["Waiting",waiting,"Waiting for service","◷"],
    ["Now serving",serving,"Active service counter","↗"],
    ["Completed",completed,"Marked as completed","✓"]
  ];
  $("metricGrid").innerHTML = metrics.map(m=>`<div class="metric"><div class="metric-top"><span>${m[0]}</span><span class="metric-icon">${m[3]}</span></div><strong>${m[1]}</strong><small>${m[2]}</small></div>`).join("");
}
function renderServing() {
  const serving = getServing();
  const waiting = waitingTokens();
  const done = data.tokens.filter(t=>t.status==="completed").length;
  const denominator = Math.max(1,data.tokens.length);
  $("servingNumber").textContent = serving ? serving.id : "—";
  $("nextToken").textContent = waiting[0] ? waiting[0].id : "None";
  const percent = Math.round(done/denominator*100);
  $("queueProgress").style.width = percent+"%";
  $("progressLabel").textContent = percent+"%";
  $("staffServing").textContent = serving ? serving.id : "—";
  $("staffService").textContent = serving ? serving.service : "No active token";
}
function statusMarkup(status) { return `<span class="status ${status}">${status[0].toUpperCase()+status.slice(1)}</span>`; }
function renderQueue() {
  const rows = [...data.tokens].sort((a,b)=>a.created-b.created);
  $("queueTable").innerHTML = rows.length ? rows.map(t=>{
    const before = waitingTokens().findIndex(x=>x.id===t.id);
    const wait = t.status==="waiting" ? estimateWait(before) : t.status==="serving" ? "Now" : "—";
    return `<tr><td class="token-id">${t.id}</td><td>${escapeHtml(t.service)}</td><td>${statusMarkup(t.status)}</td><td>${wait==="Now"||wait==="—"?wait:wait+" min"}</td><td>${formatTime(t.created)}</td></tr>`;
  }).join("") : `<tr><td colspan="5" class="empty-state">No tokens yet.</td></tr>`;
}
function renderRecent() {
  const own = data.tokens.filter(t=>t.owner===currentUser?.username).slice(-4).reverse();
  $("recentTokens").innerHTML = own.length ? own.map(t=>`<div class="recent-row"><div><strong>${t.id} · ${escapeHtml(t.service)}</strong><span class="muted tiny">${formatTime(t.created)}</span></div>${statusMarkup(t.status)}</div>`).join("") : `<div class="empty-state">Your new tokens will appear here after booking.</div>`;
}
function renderManage() {
  if (!currentUser || currentUser.role === "user") return;
  const rows = data.tokens.filter(t=>t.status!=="completed" && t.status!=="cancelled");
  $("manageTable").innerHTML = rows.length ? rows.map(t=>`<tr><td class="token-id">${t.id}</td><td>${escapeHtml(t.service)}</td><td>${escapeHtml(t.priority)}</td><td>${statusMarkup(t.status)}</td><td>${t.status==="waiting" ? `<button class="mini-button" data-call="${t.id}">Call token</button>` : `<button class="mini-button" data-complete="${t.id}">Complete</button>`}</td></tr>`).join("") : `<tr><td colspan="5" class="empty-state">No active tokens.</td></tr>`;
  document.querySelectorAll("[data-call]").forEach(b=>b.addEventListener("click",()=>updateTokenStatus(b.dataset.call,"serving")));
  document.querySelectorAll("[data-complete]").forEach(b=>b.addEventListener("click",()=>updateTokenStatus(b.dataset.complete,"completed")));
}
function renderInsights() {
  const waiting = waitingTokens().length;
  const serving = getServing();
  const estimate = estimateWait(waiting);
  $("aiWait").textContent = `About ${estimate} minutes`;
  $("waitInsight").textContent = waiting ? `There are ${waiting} token(s) waiting. Estimate assumes around 7 minutes per service.` : "No tokens are currently waiting. A new token may be served soon.";
  const health = waiting < 4 ? "Balanced" : waiting < 8 ? "Busy" : "High demand";
  $("queueHealth").textContent = health;
  const width = Math.min(100, waiting*12+12);
  $("healthMeter").style.width = width+"%";
  $("healthMeter").style.background = waiting<4 ? "#20ad7b" : waiting<8 ? "#e9a13a" : "#d85c5c";
  $("healthText").textContent = `${waiting} waiting token(s) currently recorded.`;
  const tips = [];
  if (waiting === 0) tips.push("Queue is clear. Keep the service counter ready for new arrivals.");
  else if (waiting < 4) tips.push("Queue is currently manageable. Continue serving tokens in order.");
  else tips.push("Consider opening another service counter if staff are available.");
  if (waiting >= 6) tips.push("Display an updated wait estimate so visitors can plan their time.");
  if (serving) tips.push(`Finish ${serving.id} before calling the next token to avoid overlapping service.`);
  else if (waiting) tips.push("Call the oldest waiting token to keep the queue fair.");
  if (data.tokens.some(t=>t.priority==="Assistance requested" && t.status==="waiting")) tips.push("Review assistance requests and follow your organisation's accessibility process.");
  tips.push("Check whether one service type is creating a longer queue and allocate staff accordingly.");
  $("recommendations").innerHTML = tips.map(t=>`<li>${escapeHtml(t)}</li>`).join("");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
setInterval(() => { $("clock").textContent = new Date().toLocaleTimeString(); },1000);
$("themeToggle").addEventListener("click",()=>document.body.classList.toggle("dark"));
