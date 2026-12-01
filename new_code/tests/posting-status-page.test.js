const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
let dom;
const publicDir = path.join(__dirname, '..', 'public');
async function openPage({ closed = true, failure = false, confirm = true } = {}) {
    const job = { id: 7, title: 'Developer', archived_at: closed ? '2026-11-12' : null, status: closed ? 'archived' : 'open' };
    dom = new JSDOM(fs.readFileSync(path.join(publicDir, 'employer-post-job.html'), 'utf8'), { url: 'http://localhost/employer-post-job.html', runScripts: 'outside-only' });
    dom.window.requireRole = async () => ({ role: 'employer' });
    dom.window.escapeHtml = value => String(value ?? '');
    dom.window.deadlineLabel = () => 'No deadline';
    dom.window.confirm = jest.fn(() => confirm);
    dom.window.fetch = jest.fn(async (url) => {
        if (url === '/api/employer/jobs') return { ok: true, json: async () => [job] };
        if (url === '/api/jobs/7/reopen' || url === '/api/jobs/7/archive') {
            if (failure) return { ok: false, status: 409, json: async () => ({ message: 'Update or remove the expired deadline.' }) };
            job.archived_at = url.endsWith('/archive') ? '2026-11-30' : null;
            job.status = job.archived_at ? 'archived' : 'open';
            return { ok: true, status: 200, json: async () => ({}) };
        }
        throw new Error('Unexpected request: ' + url);
    });
    dom.window.eval(fs.readFileSync(path.join(publicDir, 'employer-post-job.js'), 'utf8'));
    await new Promise(setImmediate);
    return dom.window.document;
}
afterEach(() => dom?.window.close());
test('a recruiter can close then reopen the same posting through the page', async () => {
    const doc = await openPage({ closed: false });
    doc.querySelector('.archive-posting').click();
    await new Promise(setImmediate);
    expect(doc.querySelector('.archive-posting').textContent).toMatch(/Reopen posting/);
    doc.querySelector('.archive-posting').click();
    await new Promise(setImmediate);
    expect(dom.window.fetch).toHaveBeenCalledWith('/api/jobs/7/reopen', { method: 'PUT' });
    expect(doc.querySelector('.archive-posting').textContent).toMatch(/Archive posting/);
    expect(doc.getElementById('post-message').textContent).toMatch(/Posting reopened/);
});
test('a deadline rejection stays visible and leaves the posting closed', async () => {
    const doc = await openPage({ failure: true });
    doc.querySelector('.archive-posting').click();
    await new Promise(setImmediate);
    expect(doc.getElementById('post-message').textContent).toMatch(/expired deadline/);
    expect(doc.querySelector('.archive-posting').textContent).toMatch(/Reopen posting/);
    expect(doc.querySelector('.archive-posting').disabled).toBe(false);
});
test('canceling reopening sends no status update', async () => {
    const doc = await openPage({ confirm: false });
    dom.window.fetch.mockClear();
    doc.querySelector('.archive-posting').click();
    await new Promise(setImmediate);
    expect(dom.window.fetch).not.toHaveBeenCalled();
});
