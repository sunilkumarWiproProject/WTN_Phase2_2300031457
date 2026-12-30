// Client-side validation. The same rules are enforced again by the backend (Bean Validation).

export type Errors<T> = Partial<Record<keyof T, string>>;

const USERNAME = /^[A-Za-z0-9._-]{3,50}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LoginForm {
  username: string;
  password: string;
}

export function validateLogin(f: LoginForm): Errors<LoginForm> {
  const e: Errors<LoginForm> = {};
  if (!f.username.trim()) e.username = 'Username is required';
  if (!f.password) e.password = 'Password is required';
  return e;
}

export interface RegisterForm {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function validateRegister(f: RegisterForm): Errors<RegisterForm> {
  const e: Errors<RegisterForm> = {};
  if (!f.fullName.trim()) e.fullName = 'Full name is required';
  else if (f.fullName.length > 100) e.fullName = 'Full name must be at most 100 characters';
  if (!USERNAME.test(f.username)) e.username = '3-50 characters: letters, digits, . _ -';
  if (!EMAIL.test(f.email)) e.email = 'Enter a valid email address';
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'Use letters and at least one digit';
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';
  return e;
}

export interface QuestionForm {
  type: 'MCQ' | 'PROGRAMMING';
  subject: string;
  text: string;
  marks: number;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
  sampleOutput: string;
}

export function validateQuestion(f: QuestionForm): Errors<QuestionForm> {
  const e: Errors<QuestionForm> = {};
  if (!f.subject.trim()) e.subject = 'Subject is required';
  if (!f.text.trim()) e.text = 'Question text is required';
  if (!Number.isInteger(f.marks) || f.marks < 1 || f.marks > 100) e.marks = 'Marks must be 1-100';
  if (f.type === 'MCQ') {
    (['optionA', 'optionB', 'optionC', 'optionD'] as const).forEach((k) => {
      if (!f[k].trim()) e[k] = 'Required';
    });
    if (!['A', 'B', 'C', 'D'].includes(f.correctOption)) e.correctOption = 'Choose the correct option';
  } else if (!f.sampleOutput.trim()) {
    e.sampleOutput = 'Expected output is required';
  }
  return e;
}

export interface ExamForm {
  title: string;
  subject: string;
  durationMinutes: number;
  questionCount: number;
}

export function validateExam(f: ExamForm): Errors<ExamForm> {
  const e: Errors<ExamForm> = {};
  if (!f.title.trim()) e.title = 'Title is required';
  if (!f.subject.trim()) e.subject = 'Subject is required';
  if (!Number.isInteger(f.durationMinutes) || f.durationMinutes < 1 || f.durationMinutes > 300)
    e.durationMinutes = 'Duration must be 1-300 minutes';
  if (f.questionCount < 1) e.questionCount = 'Select at least one question';
  return e;
}

export function validateSchedule(start: string, end: string, durationMinutes: number): string | null {
  if (!start || !end) return 'Start and end time are required';
  const s = new Date(start).getTime();
  const en = new Date(end).getTime();
  if (en <= s) return 'End time must be after start time';
  if ((en - s) / 60000 < durationMinutes) return `The window must be at least ${durationMinutes} minutes`;
  if (en <= Date.now()) return 'End time is in the past';
  return null;
}

export const hasErrors = (e: object) => Object.keys(e).length > 0;

export interface PasswordChangeForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/** Same rules as the backend: 8+ characters, a letter and a digit, different from the current one. */
export function validatePasswordChange(f: PasswordChangeForm, username?: string): Errors<PasswordChangeForm> {
  const e: Errors<PasswordChangeForm> = {};
  if (!f.currentPassword) e.currentPassword = 'Enter your current password';
  if (f.newPassword.length < 8) e.newPassword = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(f.newPassword) || !/\d/.test(f.newPassword)) e.newPassword = 'Use letters and at least one digit';
  else if (f.newPassword === f.currentPassword) e.newPassword = 'Choose a password different from the current one';
  else if (username && f.newPassword.toLowerCase() === username.toLowerCase()) e.newPassword = 'The password must not be your username';
  if (f.confirmPassword !== f.newPassword) e.confirmPassword = 'Passwords do not match';
  return e;
}

/** 0-4 strength score used by the password meters. */
export function passwordStrength(p: string): number {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++;
  return p ? Math.max(1, s) : 0;
}
