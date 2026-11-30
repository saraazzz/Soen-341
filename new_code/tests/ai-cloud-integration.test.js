const mockRead = jest.fn();
jest.mock('../server/cloud-resume-reader', () => ({ readCloudResumeParts: (...args) => mockRead(...args) }));
const { readResumeParts, tryReadResumeParts } = require('../server/ai/resume-reader');
const reference = 'r2/profile-resumes/00000000-0000-4000-8000-000000000000.pdf';
beforeEach(() => mockRead.mockReset());
test('shared AI reader accepts private cloud resumes and preserves caller limits', async () => {
    const parts = [{inlineData:{mimeType:'application/pdf', data:'dGVzdA=='}}];
    mockRead.mockResolvedValue(parts);
    expect(await readResumeParts(reference, { maxTextChars:8000, maxBytes:1024 })).toEqual({parts,usedResume:true});
    expect(mockRead).toHaveBeenCalledWith(reference,8000,1024);
});
test('cloud failures use shared typed errors without leaking provider details', async () => {
    mockRead.mockRejectedValue(new Error('private provider metadata'));
    await expect(readResumeParts(reference)).rejects.toMatchObject({ code:'UNREADABLE',status:400 });
    expect(await tryReadResumeParts(reference)).toEqual({parts:[],usedResume:false,reason:'UNREADABLE'});
});
