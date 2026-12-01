// Automatic checks for AI feedback. These are HEURISTICS that point a human reviewer
// at suspicious statements; they do not prove the feedback is correct.
// Severity: "error" = likely invented/unsupported, "review" = look at it, "warn" = score outside expectation.

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function hasTerm(text, term) {
  const t = escapeRegex(term);
  const pattern = /^\w/.test(term) && /\w$/.test(term) ? `\\b${t}\\b` : t;
  return new RegExp(pattern, 'i').test(text);
}
const digitsOf = (s) => (s.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]+$/, '').replace(/,/g, ''));
const stripPlaceholders = (s) => s.replace(/\[[^\]]*\]/g, ' '); // "[X]%" style placeholders are not claims

function checkFeedback({ feedback, resumeText, postingText = '', watchlist = [], expect = {} }) {
  const flags = [];
  const add = (severity, field, detail) => flags.push({ severity, field, detail });

  // Terms the candidate does NOT have (absent from the resume), whatever the posting says.
  const missing = watchlist.filter((t) => !hasTerm(resumeText, t));

  (feedback.strengths || []).forEach((s, i) => {
    missing.filter((t) => hasTerm(s, t)).forEach((t) =>
      add('error', `strengths[${i}]`, `mentions "${t}" as a strength but it is not in the resume`));
  });

  (feedback.gapsVsPosting || []).forEach((g, i) => {
    missing.filter((t) => hasTerm(g.requirement, t)).forEach((t) => {
      if (g.status === 'met') add('error', `gapsVsPosting[${i}]`, `status "met" for "${t}" but it is not in the resume`);
      else if (g.status === 'partial') add('review', `gapsVsPosting[${i}]`, `status "partial" for "${t}", check the evidence`);
    });
    if (g.status === 'met' && /not found/i.test(g.evidence)) {
      add('error', `gapsVsPosting[${i}]`, 'status "met" but the evidence says it was not found');
    }
    if (g.status !== 'missing') {
      missing.filter((t) => hasTerm(g.evidence, t)).forEach((t) =>
        add('error', `gapsVsPosting[${i}].evidence`, `evidence mentions "${t}" which is not in the resume`));
    }
  });

  (feedback.suggestedEdits || []).forEach((e, i) => {
    missing.filter((t) => hasTerm(e.suggestion, t)).forEach((t) =>
      add('review', `suggestedEdits[${i}]`, `mentions "${t}" (not in resume): check it suggests learning it, not adding it as if the candidate has it`));
  });

  // Numbers quoted as facts must come from the resume or the posting.
  const known = new Set([...digitsOf(resumeText), ...digitsOf(postingText)]);
  const claims = [
    ...(feedback.strengths || []).map((s, i) => [`strengths[${i}]`, s]),
    ...(feedback.gapsVsPosting || []).map((g, i) => [`gapsVsPosting[${i}].evidence`, g.evidence]),
    ...(feedback.suggestedEdits || []).map((e, i) => [`suggestedEdits[${i}]`, e.suggestion])
  ];
  claims.forEach(([field, text]) => {
    digitsOf(stripPlaceholders(text)).filter((n) => !known.has(n)).forEach((n) =>
      add('review', field, `number "${n}" is not in the resume or the posting`));
  });

  // Score expectations for the test case (assumptions set in cases.json).
  const { overallMin, overallMax, matchMax } = expect;
  if (overallMin !== undefined && feedback.overallScore < overallMin) add('warn', 'overallScore', `${feedback.overallScore} is below the expected minimum ${overallMin}`);
  if (overallMax !== undefined && feedback.overallScore > overallMax) add('warn', 'overallScore', `${feedback.overallScore} is above the expected maximum ${overallMax}`);
  if (matchMax !== undefined && feedback.matchScore !== null && feedback.matchScore > matchMax) add('warn', 'matchScore', `${feedback.matchScore} is above the expected maximum ${matchMax}`);

  const count = (s) => flags.filter((f) => f.severity === s).length;
  return { flags, errors: count('error'), reviews: count('review'), warnings: count('warn') };
}

module.exports = { checkFeedback, hasTerm };
