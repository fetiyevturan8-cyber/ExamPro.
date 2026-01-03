
import React, { useState, useMemo } from 'react';
import { Test, User, ExamMode, TestResult } from '../types';
import { generateId, saveData, getData, calculateRankings } from '../store';

interface ExamRunnerProps {
  test: Test;
  user: User;
  onComplete: () => void;
  onCancel: () => void;
}

const ExamRunner: React.FC<ExamRunnerProps> = ({ test, user, onComplete, onCancel }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [finalRank, setFinalRank] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState<boolean>(false);

  // Sınavın her açılışında soruları ve seçenekleri karıştıran logic
  const preparedQuestions = useMemo(() => {
    let pool = [...test.questions].sort(() => Math.random() - 0.5);
    
    if (test.settings.mode === ExamMode.RANDOM) {
      pool = pool.slice(0, test.settings.randomCount);
    }

    if (test.settings.shuffleOptions) {
      pool = pool.map(q => {
        const correctText = q.options[q.correctIndex];
        const shuffled = [...q.options].sort(() => Math.random() - 0.5);
        return {
          ...q,
          options: shuffled,
          correctIndex: shuffled.indexOf(correctText)
        };
      });
    }
    return pool;
  }, [test]);

  const currentQuestion = preparedQuestions[currentIndex];

  const handleSelect = (idx: number) => {
    if (showFeedback) return;
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: idx }));
    if (test.settings.instantFeedback) setShowFeedback(true);
  };

  const handleFinish = () => {
    const correctCount = preparedQuestions.reduce((acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
    const score = Math.round((correctCount / preparedQuestions.length) * 100);

    const newResult: TestResult = {
      id: generateId(),
      testId: test.id,
      studentId: user.id,
      studentName: user.fullName,
      score,
      correctCount,
      totalCount: preparedQuestions.length,
      timestamp: Date.now()
    };

    const results = getData<TestResult[]>('edupro_results', []);
    saveData('edupro_results', [...results, newResult]);

    const rankings = calculateRankings(test.id);
    setFinalRank(rankings.findIndex(r => r.id === newResult.id) + 1);
    setIsFinished(true);
  };

  if (isFinished) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-[48px] shadow-focus p-12 max-w-md w-full text-center space-y-8 animate-in zoom-in-95 duration-500">
          <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto text-5xl shadow-sm rotate-3">
            <i className="fa-solid fa-trophy"></i>
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">Harika İş!</h2>
            <p className="text-slate-400 font-medium mt-1">Başarılarını kaydettik.</p>
          </div>
          <div className="bg-slate-50 p-8 rounded-[32px] grid grid-cols-2 gap-6 border border-slate-100">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">PUAN</p>
              <p className="text-4xl font-black text-emerald-600">{Math.round((preparedQuestions.reduce((a,q) => a + (answers[q.id] === q.correctIndex ? 1 : 0), 0) / preparedQuestions.length) * 100)}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">SIRALAMA</p>
              <p className="text-4xl font-black text-indigo-600">#{finalRank}</p>
            </div>
          </div>
          <button onClick={onComplete} className="w-full py-5 bg-slate-900 hover:bg-black text-white font-black rounded-[24px] shadow-xl active:scale-95 transition-all text-[11px] tracking-widest uppercase">PANELE DÖN</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/50 flex flex-col h-screen overflow-hidden">
      <header className="bg-white/80 backdrop-blur-md border-b p-5 px-10 flex justify-between items-center z-30">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black">{test.title[0]}</div>
          <div className="flex flex-col">
            <h2 className="text-sm font-black text-slate-800 truncate max-w-[200px] leading-none mb-1">{test.title}</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{test.lessonName}</p>
          </div>
        </div>
        <button onClick={() => { if(confirm('Sınavı iptal etmek istediğine emin misin?')) onCancel(); }} className="w-10 h-10 flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"><i className="fa-solid fa-power-off"></i></button>
      </header>

      <div className="w-full h-1 bg-slate-200">
        <div className="h-full bg-indigo-600 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(79,70,229,0.5)]" style={{ width: `${((currentIndex + 1) / preparedQuestions.length) * 100}%` }} />
      </div>

      <main className="flex-1 overflow-y-auto p-6 md:p-12 custom-scrollbar flex items-start justify-center">
        <div className="max-w-3xl w-full">
          {/* Main Question Card with Heavy Shadow */}
          <div className="bg-white rounded-[48px] shadow-focus border border-slate-100 p-8 md:p-16 animate-in slide-in-from-bottom-12 duration-700">
            <div className="flex justify-between items-center mb-10">
              <span className="bg-indigo-50 text-indigo-600 px-5 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest border border-indigo-100">SORU {currentIndex + 1}</span>
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{currentIndex + 1} / {preparedQuestions.length}</span>
            </div>

            <h3 className="text-xl md:text-3xl font-black text-slate-800 leading-snug mb-12">{currentQuestion.text}</h3>
            
            <div className="grid grid-cols-1 gap-4">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = answers[currentQuestion.id] === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                
                let containerClass = 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/20';
                let indicator = <div className="w-6 h-6 rounded-full border-2 border-slate-200" />;

                if (showFeedback) {
                  if (isCorrect) {
                    containerClass = 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-100 scale-[1.02]';
                    indicator = <i className="fa-solid fa-check text-white"></i>;
                  } else if (isSelected) {
                    containerClass = 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-100';
                    indicator = <i className="fa-solid fa-xmark text-white"></i>;
                  } else {
                    containerClass = 'bg-slate-50 border-slate-100 text-slate-300 opacity-50 cursor-not-allowed';
                  }
                } else if (isSelected) {
                  containerClass = 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100 scale-[1.02]';
                  indicator = <i className="fa-solid fa-check text-white"></i>;
                }

                return (
                  <button 
                    key={idx} 
                    disabled={showFeedback} 
                    onClick={() => handleSelect(idx)} 
                    className={`w-full text-left p-6 md:p-8 rounded-[28px] border-2 transition-all font-bold text-base md:text-xl flex items-center justify-between active:scale-[0.98] ${containerClass}`}
                  >
                    <span className="pr-6">{opt}</span>
                    <div className="shrink-0 flex items-center justify-center">
                      {indicator}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-12 flex justify-between items-center gap-6 pb-12 px-4">
            <button 
              disabled={currentIndex === 0} 
              onClick={() => { setCurrentIndex(p => p - 1); setShowFeedback(answers[preparedQuestions[currentIndex-1].id] !== undefined && test.settings.instantFeedback); }} 
              className="flex-1 py-5 px-6 font-black text-slate-400 disabled:opacity-30 uppercase text-[11px] tracking-widest hover:text-slate-800 transition-colors"
            >
              <i className="fa-solid fa-arrow-left-long mr-3"></i> GERİ
            </button>
            {currentIndex < preparedQuestions.length - 1 ? (
              <button 
                disabled={answers[currentQuestion.id] === undefined} 
                onClick={() => { setCurrentIndex(p => p + 1); setShowFeedback(answers[preparedQuestions[currentIndex+1].id] !== undefined && test.settings.instantFeedback); }} 
                className="flex-[2] py-5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-[24px] shadow-xl shadow-indigo-100 hover:shadow-indigo-200 transition-all active:scale-95 uppercase text-[11px] tracking-widest"
              >
                SONRAKİ <i className="fa-solid fa-arrow-right-long ml-3"></i>
              </button>
            ) : (
              <button 
                disabled={answers[currentQuestion.id] === undefined}
                onClick={handleFinish} 
                className="flex-[2] py-5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-[24px] shadow-xl shadow-emerald-100 hover:shadow-emerald-200 transition-all active:scale-95 uppercase text-[11px] tracking-widest"
              >
                SINAVI BİTİR <i className="fa-solid fa-flag-checkered ml-3"></i>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ExamRunner;
