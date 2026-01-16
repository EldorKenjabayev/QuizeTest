
export interface Option {
  text: string;
  isCorrect: boolean;
  id: string;
}

export interface Question {
  id: string;
  text: string;
  options: Option[];
}

export interface QuizSettings {
  questionCount: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  instantFeedback: boolean;
}

export interface QuizSession {
  questions: Question[];
  currentQuestionIndex: number;
  score: number;
  userAnswers: Record<string, string>; // questionId: optionId
  startTime: number;
  isFinished: boolean;
  settings: QuizSettings;
}

export type AppView = 'home' | 'setup' | 'quiz' | 'results';
