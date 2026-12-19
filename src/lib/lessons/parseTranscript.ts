export interface ParsedLessonTranscript {
  introduction: string;
  detailedExplanation: string;
  technicalExplanation: string;
  practicalExample: string;
  knowledgeCheck: {
    question: string;
    answer: string | null;
    raw: string;
  };
  sources: string;
  approvalBadgeText: string | null;
  rawTranscript: string;
}

const SECTION_REGEX =
  /(^|\n)(INTRODUCTION|DETAILED EXPLANATION|TECHNICAL EXPLANATION|PRACTICAL WORKPLACE EXAMPLE|KNOWLEDGE CHECK|SOURCES):\s*/g;

export function parseLessonTranscript(transcript: string): ParsedLessonTranscript {
  const raw = (transcript || "").trim();
  const sections: Record<string, string> = {};

  const matches: Array<{ key: string; start: number; contentStart: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = SECTION_REGEX.exec(raw)) !== null) {
    matches.push({
      key: match[2],
      start: match.index,
      contentStart: match.index + match[0].length,
    });
  }

  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : raw.length;
    sections[cur.key] = raw.slice(cur.contentStart, nextStart).trim();
  }

  let sources = sections["SOURCES"] || "";
  let approvalBadgeText: string | null = null;
  if (sources.includes("| APPROVAL STATUS:")) {
    const [srcPart, statusPart] = sources.split("| APPROVAL STATUS:");
    sources = srcPart.trim();
    approvalBadgeText = statusPart.trim();
  }

  const kcRaw = sections["KNOWLEDGE CHECK"] || "";
  let kcQuestion = kcRaw;
  let kcAnswer: string | null = null;
  const ansMatch = kcRaw.match(/^(.*?)\s*\(Answer:\s*([\s\S]+)\)\s*$/i);
  if (ansMatch) {
    kcQuestion = ansMatch[1].trim();
    kcAnswer = ansMatch[2].trim();
  }

  return {
    introduction: sections["INTRODUCTION"] || "",
    detailedExplanation: sections["DETAILED EXPLANATION"] || (matches.length === 0 ? raw : ""),
    technicalExplanation: sections["TECHNICAL EXPLANATION"] || "",
    practicalExample: sections["PRACTICAL WORKPLACE EXAMPLE"] || "",
    knowledgeCheck: {
      question: kcQuestion,
      answer: kcAnswer,
      raw: kcRaw,
    },
    sources,
    approvalBadgeText,
    rawTranscript: raw,
  };
}
