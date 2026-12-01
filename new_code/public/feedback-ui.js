// feedback-ui.js (vanilla JS)
// General AI resume feedback on Profile.html (no job posting required).

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s ?? '';
  return d.innerHTML;
}

const feedbackButton = document.getElementById('feedbackBtn');
const feedbackPanel = document.getElementById('feedbackPanel');

function renderFeedback(f) {
  const list = arr => (arr || []).map(x => `<li>${esc(x)}</li>`).join('');
  const edits = (f.suggestedEdits || [])
    .map(e => `<li><strong>${esc(e.section)}:</strong> ${esc(e.suggestion)}</li>`)
    .join('');

  return `
    <div class="feedback-card">
      <h3>Resume score: ${esc(String(f.overallScore))}/100</h3>
      <p>${esc(f.summary)}</p>
      <h4>Strengths</h4><ul>${list(f.strengths)}</ul>
      <h4>Suggested edits</h4><ul>${edits}</ul>
      <h4>ATS tips</h4><ul>${list(f.atsTips)}</ul>
    </div>`;
}

if (feedbackButton && feedbackPanel) {
  feedbackButton.addEventListener('click', async () => {
    feedbackButton.disabled = true;
    feedbackPanel.innerHTML = '<p>Analyzing your resume...</p>';
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      feedbackPanel.innerHTML = renderFeedback(data);
    } catch (e) {
      feedbackPanel.innerHTML = `<p class="feedback-error">Could not get feedback: ${esc(e.message)}</p>`;
    } finally {
      feedbackButton.disabled = false;
    }
  });
}
