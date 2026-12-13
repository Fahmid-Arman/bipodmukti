/* Web sign-up: Applink OTP request -> verify -> add family contacts. */

const { esc, api } = BM;
let token = null;
const $ = (id) => document.getElementById(id);
const show = (id) => ["step1", "step2", "step3"].forEach((s) => $(s).classList.toggle("hidden", s !== id));
const say = (html, cls = "err-box") => { $("msg").innerHTML = html ? `<div class="${cls}">${html}</div>` : ""; };

(async () => {
  const info = await api("/api/public/info");
  const simulated = info.demoOnly || info.mode === "simulator";
  if (simulated) {
    $("join-details").textContent = "Use a fictional number such as 01900000091. Add that number in the phone simulator to read the verification code.";
    $("number").placeholder = "01900000091";
  }
  $("area").innerHTML = info.areas.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}, ${esc(a.district)}</option>`).join("");
  $("consent").textContent = simulated ? "No charges apply to the demo." : `By continuing you agree: ${info.consentText}`;
  $("contacts").innerHTML = [1, 2, 3].map((i) => `
    <div class="row">
      <div><label for="contact-name-${i}">Name ${i}</label><input id="contact-name-${i}" name="n${i}" maxlength="24" placeholder="${i === 1 ? "e.g. Karim" : ""}"></div>
      <div><label for="contact-mobile-${i}">Mobile ${i}</label><input id="contact-mobile-${i}" name="m${i}" inputmode="tel" placeholder="01XXXXXXXXX"></div>
      <div><label for="contact-relation-${i}">Relation ${i}</label><input id="contact-relation-${i}" name="r${i}" maxlength="16" placeholder="son"></div>
    </div>`).join("");
  $("step1").querySelector("button").disabled = false;
})().catch(() => say("Sign-up is temporarily unavailable. Please refresh to try again."));

$("step1").addEventListener("submit", async (e) => {
  e.preventDefault();
  say("");
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  try {
    const r = await api("/api/join/start", { method: "POST", body: { name: $("name").value, number: $("number").value, areaId: $("area").value } });
    token = r.token;
    $("sentTo").innerHTML = `We sent a code to <b>${esc(r.sentTo)}</b>. It is valid for 5 minutes.`;
    show("step2");
    $("otp").focus();
  } catch (err) { say(esc(err.message)); }
  btn.disabled = false;
});

$("step2").addEventListener("submit", async (e) => {
  e.preventDefault();
  say("");
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  try {
    const r = await api("/api/join/verify", { method: "POST", body: { token, otp: $("otp").value } });
    $("welcome").innerHTML = `Welcome${r.name ? `, ${esc(r.name)}` : ""}. Your number is verified and your subscription is <b>${esc(r.subscription)}</b>.`;
    show("step3");
  } catch (err) { say(esc(err.message)); }
  btn.disabled = false;
});

$("restart").addEventListener("click", () => { token = null; show("step1"); say(""); });

$("step3").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const contacts = [1, 2, 3].map((i) => ({ name: f[`n${i}`].value, number: f[`m${i}`].value, relation: f[`r${i}`].value })).filter((c) => c.number.trim());
  if (!contacts.length) { say("Add at least one number."); return; }
  const button = f.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    const r = await api("/api/join/contacts", { method: "POST", body: { token, contacts } });
    const bad = r.results.filter((x) => !x.ok);
    const saved = r.contacts.map((c) => `${esc(c.name || c.number)} (${esc(c.status)})`).join(", ");
    const failures = bad.map((b) => esc(b.number)).join(", ");
    say([saved ? `Family contacts: ${saved}.` : "", failures ? `Could not add ${failures}.` : ""].filter(Boolean).join(" "), saved ? "ok-box" : "err-box");
  } catch (err) { say(esc(err.message)); }
  finally { button.disabled = false; }
});
