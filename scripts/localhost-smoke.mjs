/**
 * Smoke HTTP — chatbot & pages (6 tests).
 *
 *   BASE_URL=http://localhost:3000 node scripts/localhost-smoke.mjs
 *   PREVIEW_URL=https://xxx.vercel.app  (affiché dans le bandeau final ; défaut = BASE_URL)
 */

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const PREVIEW_URL = (process.env.PREVIEW_URL ?? BASE_URL).replace(/\/$/, "");

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  console.log(`[smoke] BASE_URL=${BASE_URL}`);

  const ping = await fetch(`${BASE_URL}/`, { method: "GET" });
  assert(ping.ok, `TEST 1 FAIL: GET / -> HTTP ${ping.status}`);
  console.log("TEST 1 OK — GET /");

  const dbg = await fetch(`${BASE_URL}/api/chatbot`, { method: "GET", cache: "no-store" });
  const dbgJson = await dbg.json().catch(() => ({}));
  assert(dbg.ok, `TEST 2 FAIL: GET /api/chatbot -> HTTP ${dbg.status}`);
  assert(dbgJson.ok === true, `TEST 2 FAIL: JSON attendu ok:true, reçu ${JSON.stringify(dbgJson).slice(0, 300)}`);
  console.log("TEST 2 OK — GET /api/chatbot");

  const post1 = await fetch(`${BASE_URL}/api/public/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: "test",
      context: { surface: "localhost_smoke" },
    }),
  });
  const post1Json = await post1.json().catch(() => ({}));
  assert(post1.ok, `TEST 3 FAIL: POST /api/public/chat -> HTTP ${post1.status} ${JSON.stringify(post1Json).slice(0, 400)}`);
  assert(post1Json.success === true, `TEST 3 FAIL: success!=true ${JSON.stringify(post1Json).slice(0, 400)}`);
  assert(String(post1Json.reply ?? "").length > 0, "TEST 3 FAIL: reply vide");
  console.log("TEST 3 OK — POST /api/public/chat (premier message)");

  const cid =
    typeof post1Json.conversationId === "string" ? post1Json.conversationId : null;
  assert(cid && cid.length > 0, "TEST 4 FAIL: conversationId manquant après TEST 3");

  const post2 = await fetch(`${BASE_URL}/api/public/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conversationId: cid,
      message: "deuxième tour",
      context: { surface: "localhost_smoke" },
    }),
  });
  const post2Json = await post2.json().catch(() => ({}));
  assert(post2.ok, `TEST 4 FAIL: POST /api/public/chat (suite) -> HTTP ${post2.status}`);
  assert(post2Json.success === true, `TEST 4 FAIL: success!=true ${JSON.stringify(post2Json).slice(0, 400)}`);
  assert(String(post2Json.reply ?? "").length > 0, "TEST 4 FAIL: reply vide");
  console.log("TEST 4 OK — POST /api/public/chat (conversation suivante)");

  const widget = await fetch(`${BASE_URL}/api/chatbot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: "ping widget",
      context: { surface: "smoke_widget" },
    }),
  });
  const widgetJson = await widget.json().catch(() => ({}));
  assert(widget.ok, `TEST 5 FAIL: POST /api/chatbot -> HTTP ${widget.status} ${JSON.stringify(widgetJson).slice(0, 400)}`);
  assert(widgetJson.success === true, `TEST 5 FAIL: success!=true`);
  assert(String(widgetJson.reply ?? "").length > 0, "TEST 5 FAIL: reply vide");
  console.log("TEST 5 OK — POST /api/chatbot");

  const chatPage = await fetch(`${BASE_URL}/chat`, { method: "GET" });
  assert(chatPage.ok, `TEST 6 FAIL: GET /chat -> HTTP ${chatPage.status}`);
  console.log("TEST 6 OK — GET /chat");

  console.log("");
  console.log("CHATBOT 100% SUCCÈS - 6 TESTS OK");
  console.log(`Preview : ${PREVIEW_URL}`);
}

main().catch((e) => {
  console.error("[smoke] FAIL:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
