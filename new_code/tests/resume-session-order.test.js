const request = require('supertest');
jest.mock('mysql2', () => ({ createConnection: jest.fn(() => ({ query: jest.fn(), connect: jest.fn() })) }));
jest.mock('mysql2/promise', () => ({ createPool: jest.fn(() => ({ query: jest.fn() })) }));
jest.mock('bcrypt', () => ({ compare: jest.fn().mockResolvedValue(true) }));
// Probe the real mount point: ownership handlers must receive the session
// established by login, regardless of the resume router's implementation.
jest.mock('../server/routes/resumes', () => (req, res) => {
    if (!req.session) return res.status(500).json({ error: 'Session middleware missing' });
    if (!req.session.userId) return res.sendStatus(401);
    res.json({ userId: req.session.userId });
});
const mysql = require('mysql2');
const app = require('../server/server');
const db = mysql.createConnection.mock.results[0].value;
test('resume router receives a session for anonymous requests', async () => {
    expect((await request(app).get('/api/resumes')).status).toBe(401);
});
test('resume router receives the identity from the login session cookie', async () => {
    db.query.mockImplementationOnce((sql, args, cb) => cb(null, [{ id: 42, role: 'job_seeker', password: 'test-hash' }]));
    const agent = request.agent(app);
    expect((await agent.post('/api/login').send({ email: 'test@example.com', password: 'test-only' })).status).toBe(200);
    const result = await agent.get('/api/resumes');
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ userId: 42 });
});
