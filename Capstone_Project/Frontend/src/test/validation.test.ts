import { validateExam, validateLogin, validateQuestion, validateRegister, validateSchedule } from '../utils/validation';
import { examPhase, formatSeconds } from '../utils/format';

const goodRegister = { fullName: 'Amy', username: 'amy_1', email: 'amy@x.com', password: 'Secret123', confirmPassword: 'Secret123' };
const goodMcq = { type: 'MCQ' as const, subject: 'Java', text: 'Q?', marks: 1, optionA: 'a', optionB: 'b', optionC: 'c', optionD: 'd', correctOption: 'B', sampleOutput: '' };

describe('validateLogin', () => {
  it('requires both fields', () => {
    expect(validateLogin({ username: ' ', password: '' })).toEqual({
      username: 'Username is required', password: 'Password is required',
    });
  });
  it('accepts filled form', () => {
    expect(validateLogin({ username: 'amy', password: 'x' })).toEqual({});
  });
});

describe('validateRegister', () => {
  it('accepts a valid form', () => {
    expect(validateRegister(goodRegister)).toEqual({});
  });
  it.each([
    ['username', { username: 'ab' }],
    ['username', { username: 'has space' }],
    ['email', { email: 'not-an-email' }],
    ['password', { password: 'short1', confirmPassword: 'short1' }],
    ['password', { password: 'lettersonly', confirmPassword: 'lettersonly' }],
    ['confirmPassword', { confirmPassword: 'Different1' }],
    ['fullName', { fullName: '' }],
  ])('rejects bad %s', (field, change) => {
    expect(validateRegister({ ...goodRegister, ...change })).toHaveProperty(field);
  });
});

describe('validateQuestion', () => {
  it('accepts a complete MCQ', () => {
    expect(validateQuestion(goodMcq)).toEqual({});
  });
  it('requires all four options and a correct answer', () => {
    const e = validateQuestion({ ...goodMcq, optionC: '', correctOption: '' });
    expect(e).toHaveProperty('optionC');
    expect(e).toHaveProperty('correctOption');
  });
  it('requires expected output for programming questions but not options', () => {
    const base = { ...goodMcq, type: 'PROGRAMMING' as const, optionA: '', correctOption: '' };
    expect(validateQuestion(base)).toEqual({ sampleOutput: 'Expected output is required' });
    expect(validateQuestion({ ...base, sampleOutput: 'cba' })).toEqual({});
  });
  it('rejects marks outside 1-100', () => {
    expect(validateQuestion({ ...goodMcq, marks: 0 })).toHaveProperty('marks');
    expect(validateQuestion({ ...goodMcq, marks: 101 })).toHaveProperty('marks');
  });
});

describe('validateExam and validateSchedule', () => {
  it('needs at least one question and a sane duration', () => {
    const e = validateExam({ title: 'T', subject: 'S', durationMinutes: 0, questionCount: 0 });
    expect(e).toHaveProperty('durationMinutes');
    expect(e).toHaveProperty('questionCount');
  });
  it('accepts the 60 question / 60 minute case study', () => {
    expect(validateExam({ title: 'Final', subject: 'Java', durationMinutes: 60, questionCount: 60 })).toEqual({});
  });
  it('rejects windows shorter than the duration', () => {
    const s = new Date(Date.now() + 3600_000);
    const e = new Date(s.getTime() + 30 * 60_000);
    expect(validateSchedule(s.toISOString(), e.toISOString(), 60)).toMatch(/at least 60/);
  });
  it('rejects end before start', () => {
    const s = new Date(Date.now() + 7200_000);
    expect(validateSchedule(s.toISOString(), new Date(Date.now() + 3600_000).toISOString(), 10)).toMatch(/after start/);
  });
  it('accepts a valid window', () => {
    const s = new Date(Date.now() + 60_000);
    expect(validateSchedule(s.toISOString(), new Date(s.getTime() + 90 * 60_000).toISOString(), 60)).toBeNull();
  });
});

describe('format helpers', () => {
  it('formats the timer', () => {
    expect(formatSeconds(3600)).toBe('01:00:00');
    expect(formatSeconds(65)).toBe('01:05');
    expect(formatSeconds(-5)).toBe('00:00');
  });
  it('computes exam phase', () => {
    const now = Date.parse('2026-12-29T10:00:00');
    expect(examPhase('DRAFT', undefined, undefined, now)).toBe('DRAFT');
    expect(examPhase('SCHEDULED', '2026-12-29T11:00:00', '2026-12-29T12:00:00', now)).toBe('UPCOMING');
    expect(examPhase('SCHEDULED', '2026-12-29T09:00:00', '2026-12-29T11:00:00', now)).toBe('OPEN');
    expect(examPhase('SCHEDULED', '2026-12-29T08:00:00', '2026-12-29T09:00:00', now)).toBe('CLOSED');
  });
});

import { validatePasswordChange } from '../utils/validation';

describe('validatePasswordChange', () => {
  const ok = { currentPassword: 'Admin@123', newPassword: 'NewPass2027', confirmPassword: 'NewPass2027' };
  it('accepts a valid change', () => {
    expect(validatePasswordChange(ok, 'admin')).toEqual({});
  });
  it('requires the current password', () => {
    expect(validatePasswordChange({ ...ok, currentPassword: '' })).toHaveProperty('currentPassword');
  });
  it('rejects weak, unchanged or username passwords', () => {
    expect(validatePasswordChange({ ...ok, newPassword: 'short1', confirmPassword: 'short1' })).toHaveProperty('newPassword');
    expect(validatePasswordChange({ ...ok, newPassword: 'onlyletters', confirmPassword: 'onlyletters' })).toHaveProperty('newPassword');
    expect(validatePasswordChange({ ...ok, newPassword: 'Admin@123', confirmPassword: 'Admin@123' })).toHaveProperty('newPassword');
    expect(validatePasswordChange({ ...ok, newPassword: 'Faculty2027', confirmPassword: 'Faculty2027' }, 'faculty2027')).toHaveProperty('newPassword');
  });
  it('requires matching confirmation', () => {
    expect(validatePasswordChange({ ...ok, confirmPassword: 'Different1' })).toHaveProperty('confirmPassword');
  });
});
