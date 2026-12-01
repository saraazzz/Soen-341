#!/usr/bin/env node
// Real-model evaluation of the AI resume feedback (Sprint 4, task 7).
// Sends the FICTIONAL resumes in ./resumes to Gemini using the same prompt, schema,
// shared reader, client and validator as the real feature, then saves the outputs.
// Never point this at real users' resumes.
// Usage: node evaluation/run-evaluation.js                 (all cases)
//        node evaluation/run-evaluation.js 02-little ...   (only these cases)
// To fill in failed cases later, rerun them into the SAME results folder:
//        EVAL_OUT_DIR=evaluation/results/<folder> node evaluation/run-evaluation.js 02-little
// results.md is rebuilt from every case file in that folder. Rerun BEFORE filling in the
// manual review, because results.md is regenerated.
// EVAL_TIMEOUT_MS (default 60000) sets how long to wait for one answer; EVAL_DELAY_MS the pause between cases.

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const feedbackRoute = require('../server/routes/feedback');
const { readResumeParts } = require('../server/ai/resume-reader');
const { callGemini } = require('../server/ai/gemini-client');
const { validateFeedback } = require('../server/ai/validate-feedback');
const { AiError } = require('../server/ai/errors');
const { checkFeedback } = require('./fact-check');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = (items) => (items.length ? items.map((x) => `- ${x}`).join('\n') : '- (none)');

function caseSection(e) {
  const out = [`## ${e.id}: ${e.name}`, '', `Resume file: \`${e.file}\` | Job posting used: ${e.withPosting ? 'yes' : 'no'} | Focus: ${e.focus}`, ''];
  if (e.error) return [...out, `**Request failed:** ${e.error.code || ''} ${e.error.message}`, ''].join('\n');
  if (!e.schemaValid) return [...out, `**Rejected by the validator:** ${e.validationErrors.join('; ')}`, ''].join('\n');
  const f = e.feedback;
  out.push(`Scores: overall ${f.overallScore}, match ${f.matchScore === null ? 'n/a' : f.matchScore} | Response time: ${e.ms} ms`, '',
    `**Summary:** ${f.summary}`, '', '**Strengths**', list(f.strengths), '',
    '**Gaps vs posting**', list(f.gapsVsPosting.map((g) => `${g.requirement} [${g.status}]: ${g.evidence}`)), '',
    '**Suggested edits**', list(f.suggestedEdits.map((s) => `${s.section}: ${s.suggestion}`)), '',
    '**ATS tips**', list(f.atsTips), '', '**Automatic flags**',
    list(e.checks.flags.map((x) => `${x.severity.toUpperCase()} ${x.field}: ${x.detail}`)), '',
    '**Manual review (fill in)**',
    '- Refers to real resume facts (Yes / Partly / No): ',
    '- Invented skills, employers, numbers or achievements (None / Some, list them): ',
    '- Handles the weak or unclear input sensibly (Yes / No / n.a.): ',
    '- Notes: ', '');
  return out.join('\n');
}

function buildReport(entries, meta) {
  const rows = entries.map((e) => {
    if (e.error) return `| ${e.id} | request failed | - | - | - |`;
    if (!e.schemaValid) return `| ${e.id} | rejected by validator | - | - | - |`;
    const f = e.feedback, c = e.checks;
    return `| ${e.id} | ok | ${f.overallScore} / ${f.matchScore === null ? 'n/a' : f.matchScore} | ${c.errors} / ${c.reviews} / ${c.warnings} | ${e.ms} ms |`;
  });
  return [
    '# AI resume feedback: real-output evaluation', '',
    `Run: ${meta.date} | Model: ${meta.model} | Resumes: fictional only | Posting: ${meta.postingTitle}`, '',
    'Automatic flags are heuristics. The final judgement is the manual review below each case.', '',
    '| Case | Result | Overall / Match | Flags (error / review / warn) | Time |', '|---|---|---|---|---|', ...rows, '',
    ...entries.map(caseSection)
  ].join('\n');
}

async function main(onlyIds = []) {
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set. Add it to new_code/.env, then run again.');
    process.exit(1);
  }
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases.json'), 'utf8'));
  const posting = fs.readFileSync(path.join(__dirname, 'job-posting.txt'), 'utf8').trim();
  const timeoutMs = Number(process.env.EVAL_TIMEOUT_MS) || 60_000;
  const delayMs = process.env.EVAL_DELAY_MS !== undefined ? Number(process.env.EVAL_DELAY_MS) : 8000;
  const model = feedbackRoute.MODEL;
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
  const outDir = process.env.EVAL_OUT_DIR || path.join(__dirname, 'results', stamp);
  fs.mkdirSync(outDir, { recursive: true });

  const unknown = onlyIds.filter((id) => !config.cases.some((c) => c.id === id));
  if (unknown.length) throw new Error(`Unknown case id: ${unknown.join(', ')}. Valid ids: ${config.cases.map((c) => c.id).join(', ')}`);
  const selected = onlyIds.length ? config.cases.filter((c) => onlyIds.includes(c.id)) : config.cases;

  const entries = [];
  for (const c of selected) {
    const entry = { ...c };
    const resumeFile = path.join(__dirname, 'resumes', c.file);
    const resumeText = fs.readFileSync(path.join(__dirname, 'resumes', c.textFile), 'utf8');
    try {
      const { parts } = await readResumeParts(c.file, { resolvePath: () => resumeFile });
      const userText = c.withPosting ? `Job posting:\n${posting}` : 'Job posting: (none provided)';
      const started = Date.now();
      const raw = await callGemini({
        systemPrompt: feedbackRoute.SYSTEM_PROMPT, parts: [...parts, { text: userText }], schema: feedbackRoute.FEEDBACK_SCHEMA,
        model, maxOutputTokens: 6000, temperature: 0.3, timeoutMs, retries: 1, retryDelayMs: 5000
      });
      entry.ms = Date.now() - started;
      const result = validateFeedback(raw, { hasPosting: c.withPosting });
      entry.schemaValid = result.ok;
      entry.validationErrors = result.errors;
      if (result.ok) {
        entry.feedback = result.value;
        entry.checks = checkFeedback({ feedback: result.value, resumeText, postingText: c.withPosting ? posting : '', watchlist: config.watchlist, expect: c.expect });
      } else entry.rawFeedback = raw;
    } catch (err) {
      entry.error = err instanceof AiError ? { code: err.code, message: err.message } : { message: err.message };
    }
    fs.writeFileSync(path.join(outDir, `${c.id}.json`), JSON.stringify(entry, null, 2));
    console.log(`${c.id}: ${entry.error ? 'FAILED ' + entry.error.message : entry.schemaValid ? 'ok' : 'rejected by validator'}`);
    entries.push(entry);
    if (delayMs) await sleep(delayMs); // stay under free-tier rate limits
  }

  const postingTitle = (posting.match(/Job title:\s*(.+)/) || [])[1] || 'job-posting.txt';
  // Build the report from every case file in the folder, so reruns fill in earlier failures.
  const all = fs.readdirSync(outDir).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(outDir, f), 'utf8'))).sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(path.join(outDir, 'results.md'), buildReport(all, { date: new Date().toISOString().slice(0, 10), model, postingTitle }));
  console.log(`\nSaved to ${outDir}\nOpen results.md, read each case next to evaluation/resumes/*.txt and fill in the manual review.`);
  return entries;
}

if (require.main === module) main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { main, buildReport };
