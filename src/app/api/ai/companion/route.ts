import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbAll } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { safeJsonParse } from "@/lib/db";

export const runtime = "nodejs";

const reqSchema = z.object({
  message: z.string().trim().min(1).max(600),
  language: z.enum(["en", "hi"]).default("en"),
  lessonId: z.string().optional(),
  mode: z.enum(["ask", "simplify", "example", "recap", "practice"]).default("ask"),
});

interface LessonDoc {
  id: string;
  course_id: string;
  course_title: string;
  title: string;
  summary: string;
  transcript: string;
  key_points_json: string;
  definitions_json: string;
  approval_status: string;
}

// Guardrail keywords that typically request unverified proprietary specs or emergency procedures
const RESTRICTED_SPEC_PATTERNS = [
  /\b(exact|specific)\s+(steam|pressure|temperature|psi|bar|rpm|voltage|formula|chemical ratio|dosage)\b/i,
  /\b(override|bypass|disable)\s+(safety|interlock|alarm|guard)\b/i,
  /\b(salary|payroll|hr policy|leave policy|disciplinary|fire exit code)\b/i,
  /\b(stock price|competitor|weather|cricket|movie|recipe)\b/i,
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !["what", "does", "this", "that", "with", "from", "about", "explain", "give", "please", "again", "how", "the", "and", "for", "are"].includes(w));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = reqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a question for the EPACK Learning Companion." }, { status: 400 });
  }

  const { message, language, lessonId, mode } = parsed.data;

  // Guardrail check: refuse unapproved specs or off-topic queries
  if (RESTRICTED_SPEC_PATTERNS.some((re) => re.test(message))) {
    const reply =
      language === "hi"
        ? "यह जानकारी स्वीकृत EPACK प्रशिक्षण लाइब्रेरी में उपलब्ध नहीं है। मैं मशीन पैरामीटर, सुरक्षा सीमाएँ या कंपनी नीतियाँ स्वयं नहीं बनाता। कृपया अपने प्रशिक्षक (Trainer) या विभाग पर्यवेक्षक से संपर्क करें।"
        : "This information is not available in the approved EPACK training library. I do not invent machine settings, process parameters, safety procedures, or company policies. Please consult your assigned trainer or department supervisor.";

    return NextResponse.json({
      reply,
      grounded: false,
      escalateToTrainer: true,
      citations: [],
    });
  }

  const docs = dbAll<LessonDoc>(
    `SELECT l.id, l.course_id, c.title as course_title, l.title, l.summary,
            l.transcript, l.key_points_json, l.definitions_json, l.approval_status
     FROM lessons l
     JOIN courses c ON c.id = l.course_id
     WHERE l.is_published = 1`
  );

  // Score docs against query tokens (or focus on current lesson for recap/simplify/practice)
  const queryTokens = tokenize(message);

  // Also map common Hindi terms to English search terms for grounded retrieval
  const hindiAliases: Array<[RegExp, string[]]> = [
    [/ईपीएस|थर्मोकोल|eps/i, ["eps", "expanded", "polystyrene", "closed", "cell"]],
    [/बीड|मोती|कच्चा/i, ["bead", "raw", "pre", "expanded", "resin"]],
    [/प्रक्रिया|प्रोसेस|निर्माण/i, ["process", "expansion", "stabilization", "moulding", "inspection"]],
    [/सुरक्षा|सेफ्टी|ppe/i, ["safety", "hazard", "ppe", "sop"]],
    [/गुणवत्ता|क्वालिटी|दोष/i, ["quality", "inspection", "defect", "fusion"]],
  ];
  for (const [pattern, extra] of hindiAliases) {
    if (pattern.test(message)) queryTokens.push(...extra);
  }

  const scored = docs
    .map((doc) => {
      const keyPoints = safeJsonParse<string[]>(doc.key_points_json, []);
      const defs = safeJsonParse<Array<{ term: string; definition: string }>>(doc.definitions_json, []);
      const corpus = `${doc.title} ${doc.summary} ${doc.transcript} ${keyPoints.join(" ")} ${defs.map((d) => `${d.term} ${d.definition}`).join(" ")}`.toLowerCase();

      let score = 0;
      for (const tok of queryTokens) {
        if (corpus.includes(tok)) score += 2;
        if (doc.title.toLowerCase().includes(tok)) score += 3;
        if (defs.some((d) => d.term.toLowerCase().includes(tok))) score += 4;
      }
      if (lessonId && doc.id === lessonId && (mode !== "ask" || queryTokens.length === 0)) {
        score += 10;
      }
      return { doc, keyPoints, defs, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = scored[0];

  if (!top) {
    const reply =
      language === "hi"
        ? "क्षमा करें, आपके प्रश्न से संबंधित जानकारी स्वीकृत EPACK प्रशिक्षण लाइब्रेरी में नहीं मिली। कृपया किसी प्रशिक्षक से मार्गदर्शन लें या Help & Support के माध्यम से प्रश्न भेजें।"
        : "That topic is not currently available in the approved EPACK training library. Please direct this question to your assigned trainer or submit a Trainer Escalation ticket under Help & Support.";

    return NextResponse.json({
      reply,
      grounded: false,
      escalateToTrainer: true,
      citations: [],
    });
  }

  const citations = scored.slice(0, 2).map((s) => ({
    lessonId: s.doc.id,
    title: s.doc.title,
    courseTitle: s.doc.course_title,
    url: `/lessons/${s.doc.id}`,
  }));

  let reply = "";

  if (mode === "practice") {
    const firstDef = top.defs[0];
    reply =
      language === "hi"
        ? `अभ्यास प्रश्न (${top.doc.title} से):\n\nप्रश्न: "${firstDef?.term || "EPS"}" का प्रशिक्षण मॉड्यूल के अनुसार क्या अर्थ है?\n\nसंकेत उत्तर: ${firstDef?.definition || top.keyPoints[0] || top.doc.summary}`
        : `Practice Check from "${top.doc.title}":\n\nQuestion: Based on your training module, how would you explain "${firstDef?.term || "EPS"}"?\n\nReference Answer: ${firstDef?.definition || top.keyPoints[0] || top.doc.summary}`;
  } else if (mode === "example") {
    reply =
      language === "hi"
        ? `${top.doc.title} से उदाहरण:\n• ${top.keyPoints[0] || top.doc.summary}\n• अनुप्रयोग उदाहरण: उपकरण सुरक्षात्मक पैकेजिंग, कोल्ड-चेन इंसुलेटेड बॉक्स, और भवन थर्मल इंसुलेशन पैनल।\n\n(नोट: केवल स्वीकृत/डेमो प्रशिक्षण सामग्री पर आधारित।)`
        : `Example grounded in "${top.doc.title}":\n• ${top.keyPoints[0] || top.doc.summary}\n• Industrial example from the lesson: protective appliance packaging, cold-chain insulated containers, and building thermal insulation panels.\n\n(Grounded strictly in current training library content — official plant specs come from approved EPACK SOPs.)`;
  } else if (mode === "simplify" || mode === "recap") {
    const bullets = top.keyPoints.slice(0, 3).map((p) => `• ${p}`).join("\n");
    reply =
      language === "hi"
        ? `सरल सारांश — ${top.doc.title}:\n${bullets || top.doc.summary}\n\nयदि आपको प्लांट-विशिष्ट SOP विवरण चाहिए, तो कृपया अपने प्रशिक्षक से पूछें।`
        : `Simple Recap — ${top.doc.title}:\n${bullets || top.doc.summary}\n\nNeed site-specific EPACK operational parameters? Please consult your assigned trainer.`;
  } else {
    const matchedDef = top.defs.find((d) =>
      queryTokens.some((t) => d.term.toLowerCase().includes(t))
    );
    const points = top.keyPoints.slice(0, 2).map((p) => `• ${p}`).join("\n");
    if (language === "hi") {
      reply = `प्रशिक्षण लाइब्रेरी संदर्भ (${top.doc.title}):\n\n${
        matchedDef ? `${matchedDef.term}: ${matchedDef.definition}\n\n` : ""
      }मुख्य बिंदु:\n${points || top.doc.summary}\n\n(यह उत्तर केवल EPACK Academy की उपलब्ध प्रशिक्षण सामग्री पर आधारित है।)`;
    } else {
      reply = `From "${top.doc.title}":\n\n${
        matchedDef ? `${matchedDef.term}: ${matchedDef.definition}\n\n` : ""
      }${points || top.doc.summary}\n\n(Grounded in EPACK EPS Academy library. Official machine settings and emergency procedures must always come from approved EPACK SOPs.)`;
    }
  }

  return NextResponse.json({
    reply,
    grounded: true,
    escalateToTrainer: false,
    citations,
  });
}
