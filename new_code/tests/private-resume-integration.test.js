const fs = require('fs');
const path = require('path');
const request = require('supertest');
jest.mock('mysql2', () => ({ createConnection: jest.fn(() => ({query:jest.fn(),connect:jest.fn()})) }));
jest.mock('mysql2/promise', () => ({ createPool: jest.fn(() => ({query:jest.fn()})) }));
jest.mock('bcrypt', () => ({ compare: jest.fn().mockResolvedValue(true) }));
const app = require('../server/server');
const db = require('mysql2').createConnection.mock.results[0].value;
const { pool } = require('../server/db');
const { PROFILE_RESUME_DIR } = require('../server/application-resumes');
const fileName = 'integration-owned-resume.pdf';
const file = path.join(PROFILE_RESUME_DIR,fileName);
beforeAll(() => { fs.mkdirSync(PROFILE_RESUME_DIR,{recursive:true});fs.writeFileSync(file,'%PDF-1.4 fictional integration resume'); });
afterAll(() => { fs.unlinkSync(file); });
beforeEach(() => { db.query.mockReset();pool.query.mockReset(); });
async function login() {
    db.query.mockImplementationOnce((sql,args,cb) => cb(null,[{id:42,role:'job_seeker',password:'test-hash'}]));
    const agent = request.agent(app);
    expect((await agent.post('/api/login').send({email:'test@example.com',password:'test-only'})).status).toBe(200);
    return agent;
}
test('real builder and local resume endpoints deny anonymous access', async () => {
    expect((await request(app).get('/api/resumes')).status).toBe(401);
    expect((await request(app).get('/api/profile/resume')).status).toBe(401);
    expect(pool.query).not.toHaveBeenCalled();
});
test('real builder reads use the login identity and hide another owner record', async () => {
    const agent = await login();
    pool.query.mockResolvedValueOnce([[]]);
    expect((await agent.get('/api/resumes/99?user_id=99')).status).toBe(404);
    expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('user_id = ?'),['99',42]);
});
test('real builder updates use the login identity and reject missing ownership', async () => {
    const agent = await login();
    pool.query.mockResolvedValueOnce([{affectedRows:0}]);
    expect((await agent.put('/api/resumes/99').send({data:{},user_id:99})).status).toBe(404);
    expect(pool.query.mock.calls[0][1].slice(-2)).toEqual(['99',42]);
});
test('private local PDF opens through the authenticated route in a hidden checkout', async () => {
    const agent = await login();
    db.query.mockImplementationOnce((sql,args,cb) => {expect(args).toEqual([42]);cb(null,[{resume_path:fileName}]);});
    const result = await agent.get('/api/profile/resume?userId=99');
    expect(result.status).toBe(200);
    expect(result.headers['cache-control']).toBe('private, no-store');
    expect(result.body.toString()).toContain('fictional integration resume');
});
