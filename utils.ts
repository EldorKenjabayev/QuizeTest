
import { Question, Option, QuizSettings } from './types';

/**
 * Parserni yangilash: Savollar soni xato hisoblanmasligi uchun
 * faqat qator boshidagi '?' belgilarini qidiradi.
 */
export const parseQuizText = (text: string): Question[] => {
  // Regex: Qator boshidagi '?' belgisi bo'yicha bo'lish
  // (?:\r?\n|^) -> Qator boshi yoki yangi qator
  const blocks = text.split(/(?:\r?\n|^)\?/g).map(b => b.trim()).filter(b => b.length > 0);

  return blocks.map((block, index) => {
    const lines = block.split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);
      
    if (lines.length === 0) return null;

    const questionText = lines[0];
    const options: Option[] = lines.slice(1).map((line, optIndex) => {
      const isCorrect = line.startsWith('+');
      const cleanText = line.slice(1).trim();
      
      return {
        id: `q${index}-o${optIndex}`,
        text: cleanText,
        isCorrect,
      };
    });

    return {
      id: `q-${index}`,
      text: questionText,
      options,
    };
  }).filter(q => q !== null && q.options.length > 0) as Question[];
};

export const shuffleArray = <T,>(array: T[]): T[] => {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

/**
 * Sozlamalarga muvofiq test savollarini tayyorlash
 */
export const prepareQuiz = (allQuestions: Question[], settings: QuizSettings): Question[] => {
  let questions = [...allQuestions];
  
  // 1. Savollarni aralashtirish
  if (settings.shuffleQuestions) {
    questions = shuffleArray(questions);
  }
  
  // 2. Kerakli miqdorni olish
  questions = questions.slice(0, settings.questionCount);
  
  // 3. Variantlarni aralashtirish
  return questions.map(q => ({
    ...q,
    options: settings.shuffleOptions ? shuffleArray(q.options) : [...q.options]
  }));
};
