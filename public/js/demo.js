const statusLine = document.getElementById("carrier-result");

BM.api("/api/public/carrier").then(({ checkedAt, statusCode }) => {
  if (!statusCode || !checkedAt) return;
  const date = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
  }).format(new Date(checkedAt));
  const result = {
    S1000: "Applink accepted the subscriber base-size query.",
    E1303: "Applink requires the hosting address on its allowlist.",
  }[statusCode] || "See the repository for integration details.";
  statusLine.textContent = `Live Applink Subscription check · ${statusCode} · ${date} Bangladesh time. ${result}`;
  statusLine.dataset.status = statusCode;
  statusLine.hidden = false;
}).catch(() => { /* The simulator is still available if the latest carrier check is missing. */ });
