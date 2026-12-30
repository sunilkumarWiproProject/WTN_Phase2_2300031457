export type Role = 'ADMIN' | 'FACULTY' | 'STUDENT';

export type AccountStatus = 'ACTIVE' | 'PENDING' | 'REJECTED';

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  status?: AccountStatus;
  createdAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  mustChangePassword?: boolean;
  passwordChangedAt?: string;
}

export type QuestionType = 'MCQ' | 'PROGRAMMING';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type Option = 'A' | 'B' | 'C' | 'D';

export interface Question {
  id: number;
  type: QuestionType;
  subject: string;
  topic?: string;
  difficulty: Difficulty;
  text: string;
  marks: number;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  correctOption?: Option;
  sampleInput?: string;
  sampleOutput?: string;
  createdBy: string;
}

export type QuestionInput = Omit<Question, 'id' | 'createdBy'>;

export interface ExamSummary {
  id: number;
  title: string;
  subject: string;
  description?: string;
  durationMinutes: number;
  startTime?: string;
  endTime?: string;
  totalMarks: number;
  questionCount: number;
  status: 'DRAFT' | 'SCHEDULED';
  createdBy: string;
}

export interface PaperQuestion {
  id: number;
  type: QuestionType;
  text: string;
  marks: number;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  sampleInput?: string;
  sampleOutput?: string;
  position: number;
}

export interface AttemptView {
  attemptId: number;
  examId: number;
  examTitle: string;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED';
  startedAt: string;
  deadline: string;
  remainingSeconds: number;
  score?: number;
  totalMarks?: number;
  pendingReview: boolean;
  questions: PaperQuestion[];
  answers: { examQuestionId: number; selectedOption?: Option; codeAnswer?: string }[];
}

export interface AttemptSummary {
  id: number;
  examId: number;
  examTitle: string;
  studentId: number;
  studentName: string;
  status: string;
  score?: number;
  totalMarks?: number;
  pendingReview: boolean;
  startedAt: string;
  submittedAt?: string;
}

export interface ReviewAnswer {
  examQuestionId: number;
  questionType: QuestionType;
  questionText: string;
  maxMarks: number;
  selectedOption?: string;
  correctOption?: string;
  codeAnswer?: string;
  marksAwarded?: number | null;
}

export interface Result {
  id: number;
  attemptId: number;
  examId: number;
  examTitle: string;
  studentId: number;
  studentName: string;
  score: number;
  totalMarks: number;
  percentage: number;
  grade: string;
  passed: boolean;
  pendingReview: boolean;
  submittedAt?: string;
  rank?: number;
}

export interface ExamAnalytics {
  examId: number;
  examTitle: string;
  attempts: number;
  averageScore: number;
  averagePercentage: number;
  highestScore: number;
  lowestScore: number;
  passPercentage: number;
  pendingReview: number;
  gradeDistribution: Record<string, number>;
}

export interface StudentAnalytics {
  studentId: number;
  studentName?: string;
  examsTaken: number;
  averagePercentage: number;
  bestPercentage: number;
  passed: number;
  trend: { examId: number; examTitle: string; percentage: number; grade: string; submittedAt?: string }[];
}

export interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  createdAt: string;
}
