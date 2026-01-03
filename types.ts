
export enum UserRole {
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT'
}

export enum TestVisibility {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE'
}

export enum TestStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE'
}

export enum ExamMode {
  SEQUENTIAL = 'SEQUENTIAL',
  RANDOM = 'RANDOM'
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface TestSettings {
  mode: ExamMode;
  randomCount: number;
  shuffleOptions: boolean;
  instantFeedback: boolean;
  allowMultipleAttempts: boolean;
  visibility: TestVisibility;
  targetClassIds: string[];
  certificates: {
    first: string;
    second: string;
    third: string;
  };
}

export interface Test {
  id: string;
  creatorId: string;
  lessonName: string;
  title: string;
  description: string;
  questions: Question[];
  settings: TestSettings;
  status: TestStatus;
  createdAt: number;
}

export interface StudentRecord {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  phone: string;
  userId?: string;
}

export interface ClassRoom {
  id: string;
  name: string;
  teacherId: string;
  inviteCode: string;
  students: StudentRecord[];
  coTeachers: string[];
}

export interface TestResult {
  id: string;
  testId: string;
  studentId: string;
  studentName: string;
  score: number;
  correctCount: number;
  totalCount: number;
  timestamp: number;
  rank?: number;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string; // Yeni alan
  password?: string; // Güvenlik için eklendi
  role: UserRole;
  code: string;
  enrolledClasses: string[];
}
