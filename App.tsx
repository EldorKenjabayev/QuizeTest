
import React, { useState, useEffect } from 'react';
import { AppView, Question, QuizSession, QuizSettings } from './types';
import { parseQuizText, prepareQuiz } from './utils';
import { 
  FileUp, 
  Settings, 
  Play, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  ChevronRight, 
  ChevronLeft, 
  Trophy, 
  Sparkles, 
  Zap, 
  LayoutGrid, 
  ListRestart, 
  CheckCircle, 
  HelpCircle, 
  Lightbulb, 
  ArrowRight,
  Trash2,
  Moon,
  Sun,
  PlusCircle,
  Library
} from 'lucide-react';

const STORAGE_KEY = 'quiz_assistant_data';
const SETTINGS_KEY = 'quiz_assistant_settings';
const THEME_KEY = 'quiz_assistant_theme';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('home');
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [settings, setSettings] = useState<QuizSettings>({
    questionCount: 10,
    shuffleQuestions: true,
    shuffleOptions: true,
    instantFeedback: true
  });
  const [session, setSession] = useState<QuizSession | null>(null);

  useEffect(() => {
    const savedQuestions = localStorage.getItem(STORAGE_KEY);
    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedQuestions) {
      try {
        const parsed = JSON.parse(savedQuestions);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAllQuestions(parsed);
          setView('setup');
        }
      } catch (e) {
        console.error("LocalStorage o'qishda xatolik:", e);
      }
    }

    if (savedSettings) {
      try {
        const parsedSettings = JSON.parse(savedSettings);
        setSettings(parsedSettings);
      } catch (e) {
        console.error("Sozlamalarni o'qishda xatolik:", e);
      }
    }

    if (savedTheme === 'dark') {
      setIsDark(true);
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, mode: 'append' | 'replace' = 'replace') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseQuizText(text);
      if (parsed.length > 0) {
        let newQuestions: Question[];
        if (mode === 'append') {
          newQuestions = [...allQuestions, ...parsed.map((q, i) => ({...q, id: `append-${allQuestions.length}-${i}`}))];
        } else {
          newQuestions = parsed;
        }

        setAllQuestions(newQuestions);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newQuestions));
        setSettings(prev => ({ 
          ...prev, 
          questionCount: Math.min(newQuestions.length, prev.questionCount || 20) 
        }));
        setView('setup');
      } else {
        alert("Fayl formatida xatolik bor. Iltimos, namunadagi formatdan foydalaning.");
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const startQuiz = () => {
    const prepared = prepareQuiz(allQuestions, settings);
    setSession({
      questions: prepared,
      currentQuestionIndex: 0,
      score: 0,
      userAnswers: {},
      startTime: Date.now(),
      isFinished: false,
      settings: { ...settings }
    });
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnswerSelection = (questionId: string, optionId: string) => {
    if (!session || session.isFinished) return;
    if (session.settings.instantFeedback && session.userAnswers[questionId]) return;

    const currentQ = session.questions[session.currentQuestionIndex];
    const selectedOpt = currentQ.options.find(o => o.id === optionId);
    
    setSession(prev => {
      if (!prev) return null;
      const isCorrect = selectedOpt?.isCorrect;
      const alreadyAnswered = !!prev.userAnswers[questionId];
      
      let newScore = prev.score;
      if (!alreadyAnswered && isCorrect) newScore += 1;
      
      if (alreadyAnswered && !prev.settings.instantFeedback) {
        const oldOpt = currentQ.options.find(o => o.id === prev.userAnswers[questionId]);
        if (oldOpt?.isCorrect) newScore -= 1;
        if (isCorrect) newScore += 1;
      }

      return {
        ...prev,
        score: newScore,
        userAnswers: { ...prev.userAnswers, [questionId]: optionId }
      };
    });
  };

  const nextQuestion = () => {
    if (!session) return;
    if (session.currentQuestionIndex < session.questions.length - 1) {
      setSession(prev => prev ? { ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1 } : null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finishQuiz();
    }
  };

  const prevQuestion = () => {
    if (!session) return;
    if (session.currentQuestionIndex > 0) {
      setSession(prev => prev ? { ...prev, currentQuestionIndex: prev.currentQuestionIndex - 1 } : null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const finishQuiz = () => {
    if (!session) return;
    setSession(prev => prev ? { ...prev, isFinished: true } : null);
    setView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearAllData = () => {
    if (confirm("Haqiqatan ham barcha yuklangan testlarni o'chirib yubormoqchimisiz?")) {
      localStorage.removeItem(STORAGE_KEY);
      setAllQuestions([]);
      setView('home');
      setSession(null);
    }
  };

  const toggleTheme = () => setIsDark(!isDark);

  const currentQuestion = session?.questions[session.currentQuestionIndex];
  const progress = session ? ((session.currentQuestionIndex + 1) / session.questions.length) * 100 : 0;
  const answeredCount = session ? Object.keys(session.userAnswers).length : 0;

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} flex flex-col items-center`}>
      {/* Header */}
      <header className={`w-full h-16 sticky top-0 backdrop-blur-xl border-b z-50 flex items-center justify-center px-4 md:px-6 transition-colors duration-300 ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-white/80 border-slate-200'}`}>
        <div className="w-full max-w-5xl flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => view !== 'quiz' && setView(allQuestions.length > 0 ? 'setup' : 'home')}>
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Sparkles size={20} />
            </div>
            <div className="hidden sm:block">
              <span className="font-black tracking-tight text-lg block leading-none">AI Quiz</span>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Assistant</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3 md:gap-6">
            {view === 'quiz' && session && (
              <div className="flex items-center gap-4">
                <div className="bg-indigo-600 text-white px-3 py-1.5 rounded-xl font-black text-sm shadow-md flex items-center gap-2">
                  <span>{session.currentQuestionIndex + 1}/{session.questions.length}</span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button 
                onClick={toggleTheme}
                className={`p-2 rounded-xl border transition-all ${isDark ? 'bg-slate-900 border-slate-800 text-yellow-400 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'}`}
                title="Mavzuni o'zgartirish"
              >
                {isDark ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="w-full max-w-5xl px-4 pt-8 md:pt-12 pb-24 flex-1">
        
        {/* VIEW: HOME */}
        {view === 'home' && (
          <div className="animate-fade-in flex flex-col items-center text-center mt-8 md:mt-12">
            <div className="relative mb-8 md:mb-10">
              <div className={`w-24 h-24 md:w-28 md:h-28 rounded-[2.5rem] shadow-2xl flex items-center justify-center text-indigo-600 border ring-8 transition-colors duration-300 ${isDark ? 'bg-slate-950 border-slate-800 ring-slate-900/50' : 'bg-white border-slate-50 ring-white'}`}>
                <FileUp size={40} className="md:w-12 md:h-12" strokeWidth={1.5} />
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-indigo-600 rounded-2xl border-4 border-white dark:border-slate-950 flex items-center justify-center text-white shadow-xl">
                <Zap size={20} fill="currentColor" />
              </div>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-black mb-6 tracking-tight leading-tight">
              Test jarayonini <br/><span className="text-indigo-600">boshlang</span>
            </h1>
            <p className={`text-base md:text-lg mb-10 max-w-xl mx-auto leading-relaxed font-medium transition-colors ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Yangi test faylini yuklang yoki mavjud savollarga qo'shing. Assistent ularni bitta tizimga jamlaydi.
            </p>

            <div className="w-full max-w-sm mx-auto space-y-4">
              <label className="group relative block cursor-pointer transition-all hover:-translate-y-1 active:scale-95">
                <div className="absolute inset-0 bg-indigo-600 rounded-3xl blur-2xl opacity-10 group-hover:opacity-30 transition-opacity"></div>
                <div className="relative bg-indigo-600 text-white p-5 rounded-2xl font-black text-lg shadow-xl flex items-center justify-center gap-3">
                  <FileUp size={22} />
                  TEST YUKLASH
                </div>
                <input type="file" accept=".txt" className="hidden" onChange={(e) => handleFileUpload(e, 'replace')} />
              </label>

              {allQuestions.length > 0 && (
                <button 
                  onClick={() => setView('setup')}
                  className={`w-full p-5 rounded-2xl font-black text-lg border-2 transition-all flex items-center justify-center gap-3 ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-indigo-600' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-600 hover:text-indigo-600'}`}
                >
                  <Play size={22} fill="currentColor" /> TESTNI DAVOM ETTIRISH
                </button>
              )}
            </div>

            {allQuestions.length > 0 && (
              <div className={`mt-10 p-4 rounded-2xl border flex items-center gap-4 max-w-sm mx-auto transition-colors ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-indigo-50 border-indigo-100'}`}>
                <div className="w-10 h-10 bg-indigo-600 text-white rounded-lg flex items-center justify-center">
                  <Library size={20} />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Hozirgi savollar to'plami</p>
                  <p className="text-sm font-black text-indigo-500">{allQuestions.length} ta savol yuklangan</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW: SETUP */}
        {view === 'setup' && (
          <div className="animate-fade-in max-w-2xl mx-auto">
            <div className={`rounded-[2.5rem] p-6 md:p-10 shadow-2xl border relative overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
              
              <div className="flex flex-col items-center mb-8">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-inner transition-colors ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                  <Settings size={28} />
                </div>
                <h2 className="text-2xl font-black mb-1">Quiz Sozlamalari</h2>
                <div className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${isDark ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                  Jami {allQuestions.length} ta savol bor
                </div>
              </div>

              <div className="space-y-6 mb-8">
                <div className={`p-6 rounded-2xl border transition-colors ${isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-xs font-black uppercase tracking-wide opacity-50">Savollar soni</span>
                    <span className="bg-indigo-600 text-white px-3 py-1 rounded-lg text-lg font-black">{settings.questionCount}</span>
                  </div>
                  <input 
                    type="range" min="1" max={allQuestions.length} value={settings.questionCount}
                    onChange={(e) => setSettings(s => ({ ...s, questionCount: parseInt(e.target.value) }))}
                    className="w-full h-2 bg-indigo-100 dark:bg-slate-800 rounded-full appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                   <button 
                    onClick={() => setSettings(s => ({ ...s, shuffleQuestions: !s.shuffleQuestions }))}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 text-center
                      ${settings.shuffleQuestions ? 'border-indigo-600 bg-indigo-600/5' : (isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white')}`}
                   >
                     <ListRestart size={18} className={settings.shuffleQuestions ? 'text-indigo-500' : 'text-slate-400'} />
                     <span className="text-[9px] font-black uppercase tracking-wider">Aralashtirish</span>
                   </button>

                   <button 
                    onClick={() => setSettings(s => ({ ...s, shuffleOptions: !s.shuffleOptions }))}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 text-center
                      ${settings.shuffleOptions ? 'border-indigo-600 bg-indigo-600/5' : (isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white')}`}
                   >
                     <LayoutGrid size={18} className={settings.shuffleOptions ? 'text-indigo-500' : 'text-slate-400'} />
                     <span className="text-[9px] font-black uppercase tracking-wider">Variantlar</span>
                   </button>

                   <button 
                    onClick={() => setSettings(s => ({ ...s, instantFeedback: !s.instantFeedback }))}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 text-center
                      ${settings.instantFeedback ? 'border-indigo-600 bg-indigo-600/5' : (isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white')}`}
                   >
                     <Zap size={18} className={settings.instantFeedback ? 'text-indigo-500' : 'text-slate-400'} />
                     <span className="text-[9px] font-black uppercase tracking-wider">Tezkor Natija</span>
                   </button>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={startQuiz}
                  className="w-full bg-slate-900 dark:bg-indigo-600 text-white py-5 px-8 rounded-2xl font-black text-xl shadow-xl hover:scale-[1.02] transition-all flex items-center justify-center gap-4 active:scale-95"
                >
                  <Play size={24} fill="currentColor" /> TESTNI BOSHLASH
                </button>

                <div className="flex gap-3">
                  <label className={`flex-1 p-4 rounded-2xl border-2 border-dashed cursor-pointer transition-all flex items-center justify-center gap-3 text-xs font-black uppercase tracking-widest ${isDark ? 'border-slate-800 text-slate-500 hover:border-indigo-500' : 'border-slate-200 text-slate-400 hover:border-indigo-500'}`}>
                    <PlusCircle size={20} /> Yana fayl qo'shish
                    <input type="file" accept=".txt" className="hidden" onChange={(e) => handleFileUpload(e, 'append')} />
                  </label>
                  <button 
                    onClick={clearAllData}
                    className={`p-4 rounded-2xl border-2 transition-all text-xs font-black uppercase tracking-widest ${isDark ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-400'}`}
                  >
                    Tozalash
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW: QUIZ */}
        {view === 'quiz' && session && currentQuestion && (
          <div className="animate-fade-in max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-8 px-2">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1 block">Ball</span>
                  <span className="text-2xl font-black text-emerald-500">{session.score}</span>
                </div>
                <div className={`w-px h-8 ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>
                <div>
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1 block">Javoblar</span>
                  <span className={`text-2xl font-black ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>{answeredCount}</span>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button 
                  disabled={session.currentQuestionIndex === 0} 
                  onClick={prevQuestion} 
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all disabled:opacity-20 active:scale-90 ${isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'}`}
                >
                  <ChevronLeft size={20} />
                </button>
                <button 
                  onClick={nextQuestion} 
                  className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white flex items-center justify-center transition-all shadow-lg active:scale-90"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className={`rounded-[2rem] p-6 md:p-10 shadow-2xl border mb-8 transition-all ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-100'}`}>
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full mb-6 ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                <HelpCircle size={14} className="text-indigo-500" />
                <span className="text-[10px] font-black uppercase tracking-widest">Savol #{session.currentQuestionIndex + 1}</span>
              </div>

              <h3 className="text-xl md:text-2xl font-black leading-tight mb-10">
                {currentQuestion.text}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentQuestion.options.map((option, idx) => {
                  const userAnswerId = session.userAnswers[currentQuestion.id];
                  const hasAnswered = !!userAnswerId;
                  const isSelected = userAnswerId === option.id;
                  const isCorrect = option.isCorrect;
                  const label = String.fromCharCode(65 + idx);
                  
                  let containerStyles = isDark ? "border-slate-800 hover:border-indigo-900 bg-slate-950/30" : "border-slate-100 hover:border-indigo-100 bg-slate-50/50";
                  let circleStyles = isDark ? "bg-slate-800 text-slate-500 border-slate-700" : "bg-white text-slate-400 border-slate-200";
                  
                  if (session.settings.instantFeedback && hasAnswered) {
                    if (isCorrect) {
                      containerStyles = isDark ? "border-emerald-700 bg-emerald-950/20 ring-4 ring-emerald-500/10" : "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-50";
                      circleStyles = "bg-emerald-500 text-white border-emerald-400";
                    } else if (isSelected && !isCorrect) {
                      containerStyles = isDark ? "border-rose-800 bg-rose-950/20 ring-4 ring-rose-500/10" : "border-rose-500 bg-rose-50 ring-4 ring-rose-50";
                      circleStyles = "bg-rose-500 text-white border-rose-400";
                    } else {
                      containerStyles = isDark ? "border-slate-800 opacity-30 grayscale" : "border-slate-100 opacity-40 grayscale-[0.8]";
                      circleStyles = isDark ? "bg-slate-800 text-slate-600" : "bg-white text-slate-300";
                    }
                  } else if (isSelected) {
                    containerStyles = isDark ? "border-indigo-600 bg-indigo-950/30 ring-4 ring-indigo-500/20" : "border-indigo-600 bg-indigo-50 ring-4 ring-indigo-50";
                    circleStyles = "bg-indigo-600 text-white border-indigo-500";
                  }

                  return (
                    <button
                      key={option.id}
                      disabled={session.settings.instantFeedback && hasAnswered}
                      onClick={() => handleAnswerSelection(currentQuestion.id, option.id)}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-4 group relative ${containerStyles}`}
                    >
                      <div className={`w-10 h-10 rounded-lg flex-shrink-0 flex items-center justify-center font-black text-sm transition-all border ${circleStyles}`}>
                        {session.settings.instantFeedback && hasAnswered && isCorrect ? <CheckCircle2 size={20} /> : 
                         session.settings.instantFeedback && hasAnswered && isSelected && !isCorrect ? <XCircle size={20} /> : 
                         label}
                      </div>
                      <span className={`text-sm md:text-base font-bold leading-snug flex-1 ${isSelected ? 'text-indigo-500 dark:text-indigo-400' : (isDark ? 'text-slate-300 group-hover:text-white' : 'text-slate-600 group-hover:text-slate-900')}`}>
                        {option.text}
                      </span>
                    </button>
                  );
                })}
              </div>

              {session.settings.instantFeedback && session.userAnswers[currentQuestion.id] && (
                <div className={`mt-8 p-6 rounded-2xl border-2 animate-fade-in flex items-start gap-4 ${isDark ? 'bg-indigo-950/20 border-indigo-900/50' : 'bg-indigo-50 border-indigo-100'}`}>
                  <Lightbulb size={24} className="text-indigo-500 flex-shrink-0" />
                  <div>
                    <h4 className={`font-black text-[10px] mb-1 uppercase tracking-wider ${isDark ? 'text-indigo-400' : 'text-indigo-900'}`}>Assistent</h4>
                    <p className={`text-sm font-bold leading-relaxed ${isDark ? 'text-slate-400' : 'text-indigo-800/70'}`}>
                      {currentQuestion.options.find(o => o.id === session.userAnswers[currentQuestion.id])?.isCorrect 
                        ? "Barakalla! To'g'ri javobni tanladingiz." 
                        : "Bu safar xato bo'ldi. To'g'ri javob yashil rangda."}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center gap-4">
               {answeredCount === session.questions.length ? (
                  <button 
                    onClick={finishQuiz}
                    className="w-full py-4 bg-emerald-600 text-white rounded-xl font-black text-lg shadow-lg hover:bg-emerald-700 transition-all active:scale-95 flex items-center justify-center gap-3 border-b-4 border-emerald-800"
                  >
                    <Trophy size={22} /> NATIJANI YAKUNLASH
                  </button>
               ) : (
                  <button 
                    onClick={nextQuestion}
                    className="w-full py-4 bg-slate-900 dark:bg-indigo-600 text-white rounded-xl font-black text-lg shadow-lg hover:opacity-90 transition-all flex items-center justify-center gap-3 border-b-4 border-black dark:border-indigo-800"
                  >
                    KEYINGI SAVOL <ArrowRight size={22} />
                  </button>
               )}
            </div>
          </div>
        )}

        {/* VIEW: RESULTS */}
        {view === 'results' && session && (
          <div className="animate-fade-in space-y-10 max-w-4xl mx-auto">
            <div className={`rounded-[2.5rem] p-8 md:p-12 shadow-2xl border flex flex-col items-center text-center relative overflow-hidden transition-colors ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-50'}`}>
              <div className="relative mb-10">
                <div className="w-28 h-28 bg-indigo-600 rounded-[2rem] flex items-center justify-center text-white shadow-2xl ring-8 ring-indigo-500/10 rotate-3">
                  <Trophy size={56} strokeWidth={1.5} />
                </div>
                <div className="absolute -bottom-3 -left-3 bg-emerald-500 text-white px-3 py-1.5 rounded-xl shadow-xl font-black text-lg border-2 border-white dark:border-slate-950">
                  {Math.round((session.score / session.questions.length) * 100)}%
                </div>
              </div>
              
              <h2 className="text-3xl md:text-4xl font-black mb-10 tracking-tight">Test Muvaffaqiyatli Yakunlandi!</h2>

              <div className="grid grid-cols-3 gap-4 w-full mb-10">
                <div className={`p-4 rounded-2xl border text-center transition-colors ${isDark ? 'bg-slate-950 border-emerald-900/50' : 'bg-emerald-50 border-emerald-100'}`}>
                  <p className="text-3xl font-black text-emerald-500">{session.score}</p>
                  <p className="text-[8px] font-black uppercase tracking-widest mt-1 opacity-50">To'g'ri</p>
                </div>
                <div className={`p-4 rounded-2xl border text-center transition-colors ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                  <p className={`text-3xl font-black ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>{session.questions.length}</p>
                  <p className="text-[8px] font-black uppercase tracking-widest mt-1 opacity-50">Jami</p>
                </div>
                <div className={`p-4 rounded-2xl border text-center transition-colors ${isDark ? 'bg-slate-950 border-rose-900/50' : 'bg-rose-50 border-rose-100'}`}>
                  <p className="text-3xl font-black text-rose-500">{session.questions.length - session.score}</p>
                  <p className="text-[8px] font-black uppercase tracking-widest mt-1 opacity-50">Xato</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-lg">
                <button 
                  onClick={() => setView('setup')} 
                  className="flex-1 bg-slate-900 dark:bg-indigo-600 text-white py-4 rounded-xl font-black text-base shadow-xl hover:opacity-90 transition-all flex items-center justify-center gap-3 active:scale-95"
                >
                  <RotateCcw size={18} /> QAYTA URINISH
                </button>
                <button 
                  onClick={() => setView('home')} 
                  className={`flex-1 py-4 rounded-xl font-black text-base border-2 transition-all ${isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-white border-slate-100 text-slate-500'}`}
                >
                  BOSHGA QAYTISH
                </button>
              </div>
            </div>

            {/* Analysis */}
            <div className="space-y-6">
               <div className="flex items-center justify-between px-4">
                  <h3 className="text-xl font-black tracking-tight">Xatolarni ko'rib chiqish</h3>
               </div>
               
               <div className="grid grid-cols-1 gap-4">
                 {session.questions.map((q, idx) => {
                   const userChoiceId = session.userAnswers[q.id];
                   const isCorrect = q.options.find(o => o.id === userChoiceId)?.isCorrect;

                   return (
                     <div key={q.id} className={`rounded-3xl p-6 border shadow-sm transition-colors relative overflow-hidden ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-100'}`}>
                       <div className={`absolute top-0 left-0 w-1 h-full ${isCorrect ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                       
                       <div className="flex flex-col md:flex-row items-start gap-4">
                         <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center font-black text-lg ${isCorrect ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
                           {idx + 1}
                         </div>
                         <div className="flex-1 w-full">
                           <p className="font-bold text-lg mb-6 leading-tight">{q.text}</p>
                           
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                             {q.options.map(opt => {
                               const isUserSelection = userChoiceId === opt.id;
                               const isCorrectAnswer = opt.isCorrect;
                               
                               let colorStyles = isDark ? "bg-slate-950 border-slate-800 text-slate-500 opacity-50" : "bg-slate-50 border-slate-100 text-slate-400 opacity-60";
                               if (isCorrectAnswer) colorStyles = isDark ? "bg-emerald-950/20 border-emerald-800 text-emerald-400 font-bold" : "bg-emerald-50 border-emerald-200 text-emerald-800 font-bold";
                               if (isUserSelection && !isCorrectAnswer) colorStyles = isDark ? "bg-rose-950/20 border-rose-800 text-rose-400 font-bold" : "bg-rose-50 border-rose-200 text-rose-800 font-bold";

                               return (
                                 <div key={opt.id} className={`p-3 rounded-lg text-xs md:text-sm border flex items-center justify-between transition-all ${colorStyles}`}>
                                   <span className="flex-1">{opt.text}</span>
                                   {isCorrectAnswer && <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0 ml-2" />}
                                   {isUserSelection && !isCorrectAnswer && <XCircle size={16} className="text-rose-500 flex-shrink-0 ml-2" />}
                                 </div>
                               );
                             })}
                           </div>
                         </div>
                       </div>
                     </div>
                   );
                 })}
               </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
