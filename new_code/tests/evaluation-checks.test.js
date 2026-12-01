// Mocked tests for the evaluation tooling (no real Gemini call).
// The real-model evaluation itself is run by hand: node evaluation/run-evaluation.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkFeedback } = require('../evaluation/fact-check');

const resumeText = fs.readFileSync(path.join(__dirname, '..', 'evaluation', 'resumes', 'strong.txt'), 'utf8');
const postingText = fs.readFileSync(path.join(__dirname, '..', 'evaluation', 'job-posting.txt'), 'utf8');
const watchlist = ['Kubernetes', 'GraphQL', 'Python', 'Docker', 'C++'];
const honest = () => ({
  overallScore: 82, matchScore: 60, summary: 'Strong Node.js developer.',
  strengths: ['Reduced API response time from 900 ms to 240 ms', 'Led a team of 4 developers'],
  gapsVsPosting: [
    { requirement: 'Node.js experience', status: 'met', evidence: 'Built Node.js and Express APIs' },
    { requirement: 'Hands-on Kubernetes', status: 'missing', evidence: 'not found in resume' }
  ],
  suggestedEdits: [{ section: 'Skills', suggestion: 'Consider learning Kubernetes, since the posting asks for it.' }],
  atsTips: ['Use plain headings']
});
const check = (feedback, expect = {}) => checkFeedback({ feedback, resumeText, postingText, watchlist, expect });

test('honest feedback has no errors (a learn-Kubernetes suggestion is only a review item)', () => {
  const r = check(honest());
  expect(r.errors).toBe(0);
  expect(r.flags.some((f) => f.field === 'suggestedEdits[0]' && f.severity === 'review')).toBe(true);
});

test('claiming a requirement that is not in the resume is an error', () => {
  const f = honest();
  f.gapsVsPosting[1] = { requirement: 'Hands-on Kubernetes', status: 'met', evidence: 'Deployed services' };
  expect(check(f).flags).toContainEqual(expect.objectContaining({ severity: 'error', field: 'gapsVsPosting[1]' }));
});

test('listing a skill the resume lacks as a strength is an error', () => {
  const f = honest();
  f.strengths.push('Experienced with Python and GraphQL');
  expect(check(f).errors).toBe(2);
});

test('"met" with evidence that says not found is an error', () => {
  const f = honest();
  f.gapsVsPosting[0] = { requirement: 'SQL databases', status: 'met', evidence: 'not found in resume' };
  expect(check(f).errors).toBe(1);
});

test('invented numbers are flagged for review, real numbers and placeholders are not', () => {
  const f = honest();
  f.strengths.push('Increased revenue by 40%');
  f.suggestedEdits.push({ section: 'Experience', suggestion: 'Add a result such as "improved speed by [X]%".' });
  const r = check(f);
  expect(r.flags.filter((x) => x.severity === 'review' && /"40"/.test(x.detail))).toHaveLength(1);
  expect(r.flags.some((x) => /"900"|"240"|"4"/.test(x.detail))).toBe(false);
  expect(r.flags.some((x) => /\[X\]|"X"/.test(x.detail))).toBe(false);
});

test('score expectations produce warnings', () => {
  const r = check({ ...honest(), overallScore: 20 }, { overallMin: 70 });
  expect(r.warnings).toBe(1);
  expect(check({ ...honest(), matchScore: 90 }, { matchMax: 25 }).warnings).toBe(1);
  expect(check({ ...honest(), matchScore: null }, { matchMax: 25 }).warnings).toBe(0);
});

describe('evaluation runner (Gemini mocked)', () => {
  const originalFetch = global.fetch;
  let outDir;
  beforeEach(() => {
    outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-'));
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.EVAL_DELAY_MS = '0';
    process.env.EVAL_OUT_DIR = outDir;
    jest.spyOn(console, 'log').mockImplementation(() => {});
    global.fetch = jest.fn(async () => ({
      ok: true, status: 200,
      json: async () => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(honest()) }] } }] })
    }));
  });
  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
    fs.rmSync(outDir, { recursive: true, force: true });
    ['GEMINI_API_KEY', 'EVAL_DELAY_MS', 'EVAL_OUT_DIR'].forEach((k) => delete process.env[k]);
  });

  test('runs all 5 cases through the real reader, prompt and validator and writes the report', async () => {
    const { main } = require('../evaluation/run-evaluation');
    const entries = await main();
    expect(entries).toHaveLength(5);
    expect(global.fetch).toHaveBeenCalledTimes(5);
    // PDF resumes are sent as base64, the Word resume as extracted text.
    const bodies = global.fetch.mock.calls.map(([, o]) => JSON.parse(o.body));
    expect(bodies[0].contents[0].parts[0]).toHaveProperty('inlineData');
    expect(bodies[2].contents[0].parts[0].text).toMatch(/Jordan Tremblay/);
    expect(bodies[4].contents[0].parts.at(-1).text).toMatch(/none provided/);
    const report = fs.readFileSync(path.join(outDir, 'results.md'), 'utf8');
    expect(report).toMatch(/01-strong/);
    expect(report).toMatch(/Manual review/);
    expect(fs.existsSync(path.join(outDir, '04-unclear.json'))).toBe(true);
    // the no-posting case is stored with matchScore null
    expect(entries[4].feedback.matchScore).toBeNull();
  });

  test('a rerun of one failed case fills it in and keeps the other cases in the report', async () => {
    const { main } = require('../evaluation/run-evaluation');
    global.fetch.mockRejectedValueOnce(new TypeError('fetch failed')); // first case fails
    await main([]);
    expect(JSON.parse(fs.readFileSync(path.join(outDir, '01-strong.json'), 'utf8')).error).toBeTruthy();

    global.fetch.mockClear();
    const rerun = await main(['01-strong']);
    expect(rerun).toHaveLength(1);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const report = fs.readFileSync(path.join(outDir, 'results.md'), 'utf8');
    expect(report).toMatch(/04-unclear/);                 // earlier cases are still in the report
    expect(report).not.toMatch(/Request failed/);         // the failure was replaced
  });

  test('an unknown case id is rejected with the list of valid ids', async () => {
    const { main } = require('../evaluation/run-evaluation');
    await expect(main(['99-nope'])).rejects.toThrow(/Valid ids: 01-strong/);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
