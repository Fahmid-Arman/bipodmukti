import assert from "node:assert/strict";
import { test } from "node:test";

process.env.SIMULATOR_ENABLED = "true";
process.env.APPLINK_SUBSCRIPTION_QUERY_BASE_URL = "http://127.0.0.1:1/subscription/query-base";
delete process.env.DASHBOARD_PASSWORD;

const { buildApp } = await import("../src/app.ts");
const { sendSms, ServiceNotConfiguredError } = await import("../src/applink/client.ts");
const { addContact, ensurePerson } = await import("../src/domain/people.ts");

test("a carrier-connected preview isolates the simulator and restricts operator actions", async () => {
  const { app, ctx } = await buildApp({ databasePath: ":memory:", logger: false });
  try {
    const info = await app.inject("/api/public/info");
    assert.equal(info.json().demoOnly, true);
    assert.equal(info.json().mode, "hybrid");

    assert.equal((await app.inject("/console?view=demo")).statusCode, 200);
    for (const url of ["/api/console/overview", "/api/console/activity", "/api/console/stream"]) {
      assert.equal((await app.inject(url)).statusCode, 503);
    }
    const diagnostic = await app.inject({ method: "POST", url: "/api/console/test", payload: { action: "otp" } });
    assert.equal(diagnostic.statusCode, 503);
    const join = await app.inject({ method: "POST", url: "/api/join/start", payload: { number: "01911111111" } });
    assert.equal(join.statusCode, 403);

    const demo = ensurePerson(ctx.db, "tel:8801900000001");
    const outside = ensurePerson(ctx.db, "tel:8801911111111", "External member");
    assert.equal(addContact(ctx, demo, "01911111111").ok, false);
    await assert.rejects(sendSms([outside.subscriber_id], "Hello"), ServiceNotConfiguredError);
    ctx.db.run("INSERT INTO incidents(ref, member_id, kind, channel, status) VALUES ('H101', ?, 'help', 'sms', 'open')", demo.id);
    ctx.db.run("INSERT INTO incidents(ref, member_id, kind, channel, status) VALUES ('H102', ?, 'help', 'sms', 'open')", outside.id);
    const latest = await app.inject({ url: "/sim/latest", query: { phones: `${demo.subscriber_id},${outside.subscriber_id}` } });
    assert.equal(latest.json().ref, "H101");

    assert.deepEqual((await app.inject("/api/public/carrier")).json(), { checkedAt: null, statusCode: null });
    const evidence = "INSERT INTO api_calls(service, status_code, status_detail, duration_ms, ok, summary, simulated) VALUES ('subscriptionQueryBase', ?, '', 1, ?, '', ?)";
    ctx.db.run(evidence, "E1303", 0, 0);
    ctx.db.run(evidence, "S1000", 1, 1);
    assert.equal((await app.inject("/api/public/carrier")).json().statusCode, "E1303");
  } finally {
    await app.close();
  }
});
