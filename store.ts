
import { User, ClassRoom, Test, TestResult } from './types';

const STORAGE_KEYS = {
  USERS: 'edupro_users',
  CLASSES: 'edupro_classes',
  TESTS: 'edupro_tests',
  RESULTS: 'edupro_results',
  CURRENT_USER: 'edupro_current_user'
};

export const getData = <T,>(key: string, defaultValue: T): T => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultValue;
};

export const saveData = <T,>(key: string, data: T): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const generateId = () => Math.random().toString(36).substr(2, 9).toUpperCase();

// Helper to calculate rankings for a specific test
export const calculateRankings = (testId: string): TestResult[] => {
  const results: TestResult[] = getData(STORAGE_KEYS.RESULTS, []);
  const testResults = results.filter(r => r.testId === testId);
  
  // Sort by score (desc), then correct count (desc), then timestamp (asc - faster is better)
  return testResults.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.timestamp - b.timestamp;
  });
};
