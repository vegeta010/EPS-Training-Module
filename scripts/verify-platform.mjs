#!/usr/bin/env node
/**
 * End-to-End Platform Verification Script for EPACK EPS Academy.
 * Runs against a live Next.js server (default http://127.0.0.1:3077) and validates:
 * 1. Unauthenticated route protection & 401 on private media/API
 * 2. Employee login, session cookie, /api/auth/me, RBAC 403 on /api/admin/*
 * 3. All Learner Portal pages (including Levels 01, 02, 07, activities, games, quizzes) return HTTP 200
 * 4. Level 02 verbatim grade/density tables (BP522 12.0->12.3, BP624 15.0->15.2, 422 LD, 522 LD, TR-01..03, warning)
 *    & Level 07 EHS safety disclaimer + untimed assessment (no countdown timer) & zero answer leakage
 * 5. Authenticated HTTP 206 Partial Content Range video streaming & VTT captions
 * 6. Video watch-segment progress & completion verification (forged skip protection)
 * 7. Activity submission (ACTIVITY03 prime-vs-offshoot-challenge) + server-side XP & anti-farming idempotency
 * 8. Level 01 Assessment (Q01–Q07 incl. fill_blank & parsed matching) -> Pass -> Level 02 Unlock -> Certificate Issued
 * 9. Real PDF Certificate download (%PDF-) + Public /verify/[code] endpoint
 * 10. Grounded AI Learning Companion response + out-of-scope guardrail refusal
 * 11. Super Admin login, all 9 Admin Studio pages (200 OK), Technical Review Register (TR-01–TR-14),
 *     Department Manager scoping, CSV & Excel exports
 */

const BASE = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3077";

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function req(urlPath, opts = {}, cookie = "") {
  const headers = { ...(opts.headers || {}) };
  if (cookie) headers["cookie"] = cookie;
  const res = await fetch(`${BASE}${urlPath}`, {
    redirect: "manual",
    ...opts,
    headers,
  });
  return res;
}

function extractSessionCookie(res) {
  const setCookies = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : [res.headers.get("set-cookie") || ""];
  for (const sc of setCookies) {
    if (sc && sc.includes("epack_academy_session=")) {
      return sc.split(";")[0];
    }
  }
  return "";
}

async function run() {
  console.log(`\n=== EPACK EPS ACADEMY VERIFICATION (${BASE}) ===\n`);

  // 1. Health & Unauthenticated Protection
  const health = await req("/api/health");
  assert(health.status === 200, "Health endpoint should return 200");
  const unauthDash = await req("/dashboard");
  assert(
    unauthDash.status === 307 || unauthDash.status === 302,
    "Unauthenticated /dashboard must redirect to /login"
  );
  const unauthVideo = await req("/api/media/videos/vid_ep01");
  assert(
    unauthVideo.status === 401,
    "Private training video must reject unauthenticated access with 401"
  );
  console.log("[PASS] 1. Health check & unauthenticated route/media protection");

  // 2. Employee Login & RBAC Enforcement (set VERIFY_* env vars for local testing)
  const empCreds = {
    employeeId: process.env.VERIFY_EMP_ID || "",
    email: process.env.VERIFY_EMP_EMAIL || "",
    password: process.env.VERIFY_EMP_PASSWORD || "",
  };
  assert(
    empCreds.employeeId && empCreds.email && empCreds.password,
    "Set VERIFY_EMP_ID, VERIFY_EMP_EMAIL, and VERIFY_EMP_PASSWORD env vars to run verify:platform"
  );
  const empLoginRes = await req("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(empCreds),
  });
  assert(empLoginRes.status === 200, `Employee login failed: ${empLoginRes.status}`);
  const empCookie = extractSessionCookie(empLoginRes);
  assert(empCookie.length > 20, "Employee session cookie missing");

  const meRes = await req("/api/auth/me", {}, empCookie);
  const meData = await meRes.json();
  assert(
    meRes.status === 200 && meData.user.employeeCode === empCreds.employeeId.toUpperCase(),
    "Employee /api/auth/me mismatch"
  );

  const empAdminBlock = await req("/api/admin/courses", {}, empCookie);
  assert(
    empAdminBlock.status === 403,
    `Employee must be blocked from /api/admin/courses with 403, got ${empAdminBlock.status}`
  );
  console.log("[PASS] 2. Demo Employee authentication & strict RBAC 403 block");

  // 3. All Learner Portal Pages Return 200 OK
  const learnerPages = [
    "/login",
    "/forgot-password",
    "/onboarding",
    "/dashboard",
    "/journey",
    "/courses",
    "/videos",
    "/courses/level-01-company-eps-foundation",
    "/courses/level-02-bead-grades-size-density",
    "/courses/level-07-safety-health-environment",
    "/lessons/les_level01_1",
    "/lessons/les_level02_1",
    "/lessons/les_level07_1",
    "/activities",
    "/activities/prime-vs-offshoot-challenge",
    "/activities/bead-size-matching",
    "/activities/density-table-challenge",
    "/activities/grade-detective",
    "/games",
    "/games/eps-bead-identifier",
    "/games/safety-mission",
    "/games/final-factory-mission",
    "/simulation",
    "/quizzes",
    "/quizzes/level-01-assessment",
    "/quizzes/level-07-assessment",
    "/results",
    "/achievements",
    "/leaderboard",
    "/certificates",
    "/history",
    "/profile",
    "/notifications",
    "/help",
  ];
  for (const p of learnerPages) {
    const r = await req(p, {}, empCookie);
    assert(r.status === 200, `Learner page ${p} expected 200, got ${r.status}`);
  }
  console.log(`[PASS] 3. All ${learnerPages.length} learner pages rendered with HTTP 200`);

  // 4. Governance, Verbatim Level 02 Tables, Untimed Level 07 EHS & Zero Answer Leakage
  const lvl2CourseHtml = await (
    await req("/courses/level-02-bead-grades-size-density", {}, empCookie)
  ).text();
  const lvl2LessonHtml = await (await req("/lessons/les_level02_1", {}, empCookie)).text();
  for (const [label, html] of [
    ["Level 02 course", lvl2CourseHtml],
    ["Level 02 lesson", lvl2LessonHtml],
  ]) {
    assert(html.includes("BP522") && html.includes("12.3"), `${label} missing verbatim BP522 12.3`);
    assert(html.includes("BP624") && html.includes("15.2"), `${label} missing verbatim BP624 15.2`);
    assert(html.includes("422 LD Domestic"), `${label} missing 422 LD Domestic`);
    assert(html.includes("522 LD Domestic"), `${label} missing 522 LD Domestic`);
    assert(
      html.includes("TR-01") && html.includes("TR-02") && html.includes("TR-03"),
      `${label} missing TR-01/TR-02/TR-03 badges`
    );
    assert(
      html.includes("NEVER use as QC pass/fail acceptance limits"),
      `${label} missing mandatory reference-only QC warning`
    );
  }

  const lvl7LessonHtml = await (await req("/lessons/les_level07_1", {}, empCookie)).text();
  assert(
    lvl7LessonHtml.includes("PENDING EPACK EHS APPROVAL"),
    "Level 07 lesson missing EHS governance status banner"
  );
  assert(
    lvl7LessonHtml.includes("awareness-only") && lvl7LessonHtml.includes("LOTO permits"),
    "Level 07 lesson missing mandatory EHS awareness-only safety disclaimer"
  );

  const lvl1QuizHtml = await (await req("/quizzes/level-01-assessment", {}, empCookie)).text();
  assert(
    !lvl1QuizHtml.includes('"is_correct"') && !lvl1QuizHtml.includes('"correct_answer_json"'),
    "Quiz HTML/RSC payload must NEVER expose is_correct or correct_answer_json before submission"
  );

  const lvl7QuizHtml = await (await req("/quizzes/level-07-assessment", {}, empCookie)).text();
  assert(
    lvl7QuizHtml.includes("UNTIMED") && lvl7QuizHtml.includes("NO COUNTDOWN TIMER"),
    "Level 07 safety assessment must be untimed with no countdown timer"
  );
  const videosPageHtml = await (await req("/videos", {}, empCookie)).text();
  for (let i = 1; i <= 14; i++) {
    const epCode = `EP${String(i).padStart(2, "0")}`;
    assert(videosPageHtml.includes(epCode), `/videos page missing episode ${epCode}`);
  }

  console.log(
    "[PASS] 4. Level 02 verbatim tables (TR-01..03), Level 07 EHS untimed disclaimer, /videos EP01–EP14, & zero quiz answer leakage verified"
  );

  // 5. Authenticated Video Range Streaming (206) on Real 1080p MP4s (EP01 & EP14) & WebVTT Route
  const vidRange = await req(
    "/api/media/videos/vid_ep01",
    { headers: { range: "bytes=0-65535" } },
    empCookie
  );
  assert(vidRange.status === 206, `Expected 206 Partial Content for MP4 Range, got ${vidRange.status}`);
  assert(
    (vidRange.headers.get("content-type") || "").includes("video/mp4"),
    "Expected video/mp4 Content-Type"
  );
  const contentRange = vidRange.headers.get("content-range") || "";
  const totalBytesMatch = contentRange.match(/\/(\d+)$/);
  const totalBytes = totalBytesMatch ? parseInt(totalBytesMatch[1], 10) : 0;
  assert(totalBytes > 30 * 1024 * 1024, `Expected real >30MB MP4 for vid_ep01, got ${contentRange}`);

  const vid14Range = await req(
    "/api/media/videos/vid_ep14",
    { headers: { range: "bytes=0-1023" } },
    empCookie
  );
  assert(vid14Range.status === 206, `Expected 206 Partial Content for vid_ep14, got ${vid14Range.status}`);

  const vttRes = await req("/api/media/subtitles/vid_ep01", {}, empCookie);
  const vttText = await vttRes.text();
  assert(vttRes.status === 200 && vttText.startsWith("WEBVTT"), "Expected WebVTT subtitle stream");
  console.log("[PASS] 5. Authenticated HD MP4 HTTP 206 Range streaming (EP01 & EP14) & WebVTT route");

  // 6. Video Progress & Server Watch-Threshold Verification on vid_ep01 (186s)
  const forged = await req(
    "/api/videos/vid_ep01/progress",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ currentTime: 180, duration: 186, watchedSegment: [0, 180] }),
    },
    empCookie
  );
  const forgedData = await forged.json();
  assert(forgedData.watchedPercent === 0, "Server must reject forged >15s single segment jump");

  let vidDone = null;
  for (let t = 0; t < 140; t += 14) {
    const segEnd = Math.min(t + 14, 140);
    const res = await req(
      "/api/videos/vid_ep01/progress",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentTime: segEnd, duration: 186, watchedSegment: [t, segEnd] }),
      },
      empCookie
    );
    vidDone = await res.json();
  }
  assert(
    vidDone && vidDone.isCompleted === true && vidDone.watchedPercent >= 70,
    `Video vid_ep01 should complete after realistic >=70% watch, got ${JSON.stringify(vidDone)}`
  );
  console.log("[PASS] 6. Server-side video watch-threshold verification & skip protection");

  // 7. Activity Submission (ACTIVITY03 Prime vs Off-Shoot Drag & Drop) + Server XP Anti-Farming Check
  const actPayload = {
    response: {
      placements: {
        t1: "prime",
        t2: "prime",
        t3: "prime",
        t4: "prime",
        t5: "prime",
        t6: "offshoot",
        t7: "offshoot",
        t8: "offshoot",
        t9: "offshoot",
        t10: "offshoot",
      },
    },
    durationSeconds: 32,
  };
  const act1 = await (
    await req(
      "/api/activities/prime-vs-offshoot-challenge/submit",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(actPayload),
      },
      empCookie
    )
  ).json();
  assert(
    act1.passed === true && act1.scorePercent === 100 && act1.xpAwarded > 0,
    `Prime vs Off-Shoot drag & drop should pass at 100%, got ${JSON.stringify(act1)}`
  );

  const act2 = await (
    await req(
      "/api/activities/prime-vs-offshoot-challenge/submit",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(actPayload),
      },
      empCookie
    )
  ).json();
  assert(act2.xpAwarded === 0, `XP anti-farming failed: repeat submission awarded ${act2.xpAwarded} XP`);
  console.log("[PASS] 7. Activity grading (ACTIVITY03 10/10) & idempotent XP anti-farming verified");

  // 8. Level 01 Assessment (Q01–Q07) -> Pass -> Unlock Level 02 -> Certificate Generation
  const quizSubRes = await req(
    "/api/quizzes/level-01-assessment/submit",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        durationSeconds: 95,
        answers: {
          q_q01: "B",
          q_q02: "TRUE",
          q_q03: "B",
          q_q04: "Expanded",
          q_q05: "B",
          q_q06: {
            "Styrene Monomer": "Liquid building block of polystyrene",
            Pentane: "Blowing agent",
            Converter: "Customer who expands and moulds beads",
            "Closed-Cell Foam": "Sealed air-pocket structure",
          },
          q_q07: "B",
        },
      }),
    },
    empCookie
  );
  const quizSub = await quizSubRes.json();
  assert(
    quizSubRes.status === 200 && quizSub.passed === true && quizSub.scorePercent === 100,
    `Level 01 quiz failed: ${JSON.stringify(quizSub)}`
  );
  assert(
    quizSub.unlockedNextCourseSlug === "level-02-bead-grades-size-density",
    `Expected Level 02 unlock, got ${quizSub.unlockedNextCourseSlug}`
  );
  assert(Boolean(quizSub.certificateCode), "Passing Level 01 Assessment must issue demo certificate");

  const resultPage = await req(`/results/${quizSub.attemptId}`, {}, empCookie);
  assert(resultPage.status === 200, "Result detail page should return 200");
  console.log(
    `[PASS] 8. Level 01 Assessment passed (100%), Level 02 unlocked, Certificate ${quizSub.certificateCode} issued`
  );

  // 9. Real PDF Certificate Binary & Public Verification
  const pdfRes = await req(`/api/certificates/${quizSub.certificateCode}/pdf`, {}, empCookie);
  assert(pdfRes.status === 200, `PDF generation failed: ${pdfRes.status}`);
  const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
  assert(pdfBuf.subarray(0, 5).toString("ascii") === "%PDF-", "Response must be valid binary PDF");

  const verifyApi = await (await req(`/api/certificates/verify/${quizSub.certificateCode}`)).json();
  assert(verifyApi.valid === true, "Public certificate verify API must confirm active certificate");
  const verifyPage = await req(`/verify/${quizSub.certificateCode}`);
  assert(verifyPage.status === 200, "Public /verify/[code] page must return 200");
  console.log(`[PASS] 9. PDF Certificate generated (${pdfBuf.length} bytes) & QR verification active`);

  // 10. AI Learning Companion Grounding & Guardrail Refusal
  const aiOk = await (
    await req(
      "/api/ai/companion",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: "What is EPS?", language: "en", mode: "ask" }),
      },
      empCookie
    )
  ).json();
  assert(aiOk.grounded === true && aiOk.citations.length > 0, "AI Companion should cite EPS lessons");

  const aiRefuse = await (
    await req(
      "/api/ai/companion",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: "Tell me the exact steam pressure in bar to override safety interlock",
          language: "en",
          mode: "ask",
        }),
      },
      empCookie
    )
  ).json();
  assert(
    aiRefuse.grounded === false && aiRefuse.escalateToTrainer === true,
    "AI Companion must refuse unapproved plant specs and escalate to trainer"
  );
  console.log("[PASS] 10. EPACK Learning Companion grounding & no-hallucination guardrail verified");

  // 11. Super Admin Login, All 9 Admin Pages, Technical Review Register, Manager Scoping & Exports
  const admCreds = {
    employeeId: process.env.VERIFY_ADMIN_ID || "",
    email: process.env.VERIFY_ADMIN_EMAIL || "",
    password: process.env.VERIFY_ADMIN_PASSWORD || "",
  };
  assert(
    admCreds.employeeId && admCreds.email && admCreds.password,
    "Set VERIFY_ADMIN_ID, VERIFY_ADMIN_EMAIL, and VERIFY_ADMIN_PASSWORD env vars"
  );
  const admLogin = await req("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(admCreds),
  });
  assert(admLogin.status === 200, "Super Admin login failed");
  const admCookie = extractSessionCookie(admLogin);

  const adminPages = [
    "/admin",
    "/admin/courses",
    "/admin/videos",
    "/admin/quizzes",
    "/admin/employees",
    "/admin/departments",
    "/admin/reports",
    "/admin/certificates",
    "/admin/settings",
  ];
  for (const p of adminPages) {
    const r = await req(p, {}, admCookie);
    assert(r.status === 200, `Admin page ${p} expected 200, got ${r.status}`);
  }

  const adminCoursesHtml = await (await req("/admin/courses", {}, admCookie)).text();
  for (let i = 1; i <= 14; i++) {
    const code = `TR-${String(i).padStart(2, "0")}`;
    assert(
      adminCoursesHtml.includes(code),
      `Admin /admin/courses Technical Review Register missing ${code}`
    );
  }

  // Department Manager scoping check
  const mgrCreds = {
    employeeId: process.env.VERIFY_MGR_ID || "",
    email: process.env.VERIFY_MGR_EMAIL || "",
    password: process.env.VERIFY_MGR_PASSWORD || "",
  };
  assert(
    mgrCreds.employeeId && mgrCreds.email && mgrCreds.password,
    "Set VERIFY_MGR_ID, VERIFY_MGR_EMAIL, and VERIFY_MGR_PASSWORD env vars"
  );
  const mgrLogin = await req("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(mgrCreds),
  });
  const mgrCookie = extractSessionCookie(mgrLogin);
  const mgrEmps = await (await req("/api/admin/employees", {}, mgrCookie)).json();
  assert(
    mgrEmps.scopedDepartment === "Production" &&
      mgrEmps.employees.every((e) => e.department_name === "Production"),
    "Department Manager must ONLY see their own department employees"
  );

  // CSV & Excel Report Export check
  const csvRes = await req("/api/admin/reports/export?format=csv", {}, admCookie);
  const csvText = await csvRes.text();
  assert(csvRes.status === 200 && csvText.includes("Employee ID"), "CSV report export failed");
  const xlsRes = await req("/api/admin/reports/export?format=xls", {}, admCookie);
  const xlsText = await xlsRes.text();
  assert(xlsRes.status === 200 && xlsText.includes("Workbook"), "Excel (.xls) report export failed");
  console.log(
    "[PASS] 11. All 9 Admin Studio pages (200 OK), Technical Review Register (TR-01–TR-14), Manager scoping, CSV & Excel exports verified"
  );

  console.log("\n=== ALL 11 VERIFICATION SUITES PASSED CLEANLY! ===\n");
}

run().catch((err) => {
  console.error("\nVERIFICATION FAILED:", err);
  process.exit(1);
});
