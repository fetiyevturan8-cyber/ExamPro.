
import React, { useState, useEffect } from 'react';
import { User, ClassRoom, Test, TestResult, TestStatus, TestVisibility } from '../types';
import { getData, saveData, generateId } from '../store';

interface StudentDashboardProps {
  user: User;
  onLogout: () => void;
  onStartExam: (test: Test) => void;
  onUserUpdate: (user: User) => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({ user: currentUser, onLogout, onStartExam, onUserUpdate }) => {
  const [activeTab, setActiveTab] = useState<'tests' | 'results'>('tests');
  const [allTests, setAllTests] = useState<Test[]>([]);
  const [results, setResults] = useState<TestResult[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const loadData = () => {
    setAllTests(getData<Test[]>('edupro_tests', []));
    setResults(getData<TestResult[]>('edupro_results', []).filter(r => r.studentId === currentUser.id));
  };

  useEffect(() => { loadData(); }, [currentUser.id]);

  const availableTests = allTests.filter(test => {
    if (test.status !== TestStatus.ACTIVE) return false;
    if (test.settings.visibility === TestVisibility.PUBLIC) return true;
    return test.settings.targetClassIds.some(targetId => currentUser.enrolledClasses.includes(targetId));
  });

  const hasTakenTest = (testId: string) => results.some(r => r.testId === testId);

  const handleJoinClass = () => {
    const code = inviteCode.trim().toUpperCase();
    if (!code) return;
    const allClasses = getData<ClassRoom[]>('edupro_classes', []);
    const foundClass = allClasses.find(c => c.inviteCode === code);
    if (foundClass) {
      if (currentUser.enrolledClasses.includes(foundClass.id)) {
        setMessage({ text: 'Zaten bu sınıftasınız.', type: 'error' });
        return;
      }
      const updatedUser = { ...currentUser, enrolledClasses: [...currentUser.enrolledClasses, foundClass.id] };
      onUserUpdate(updatedUser);
      const updatedClasses = allClasses.map(c => c.id === foundClass.id ? { ...c, students: [...c.students, { id: generateId(), firstName: currentUser.fullName, lastName: '', grade: '', phone: '', userId: currentUser.id } as any] } : c);
      saveData('edupro_classes', updatedClasses);
      setMessage({ text: `"${foundClass.name}" sınıfına hoş geldiniz!`, type: 'success' });
      setInviteCode(''); loadData();
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    } else {
      setMessage({ text: 'Hatalı kod!', type: 'error' });
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#fbfcfd]">
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-sm transition-opacity" onClick={() => setIsSidebarOpen(false)} />
      )}

      <aside className={`fixed lg:static inset-y-0 left-0 w-72 bg-emerald-950 text-white flex flex-col shadow-2xl z-50 transition-transform duration-500 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-10">
          <h2 className="text-2xl font-black font-poppins tracking-tighter">EduPro <span className="text-emerald-400">Student</span></h2>
          <p className="text-[10px] font-black uppercase text-emerald-400/40 mt-1 tracking-widest">Öğrenci Portalı</p>
        </div>
        <nav className="flex-1 px-5 space-y-2">
          {[
            { id: 'tests', icon: 'fa-graduation-cap', label: 'Sınav Merkezi' },
            { id: 'results', icon: 'fa-chart-pie', label: 'Sonuçlarım' }
          ].map(item => (
            <button 
              key={item.id} 
              onClick={() => { setActiveTab(item.id as any); setIsSidebarOpen(false); }} 
              className={`w-full flex items-center space-x-4 px-6 py-4.5 rounded-[24px] transition-all font-bold ${activeTab === item.id ? 'bg-emerald-600 shadow-xl text-white' : 'text-emerald-300/60 hover:bg-white/5 hover:text-white'}`}
            >
              <i className={`fa-solid ${item.icon} text-lg`}></i><span className="text-sm">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-8 mt-auto border-t border-white/5">
          <div className="flex items-center space-x-3 p-4 bg-white/5 rounded-[24px] mb-6 overflow-hidden">
            <div className="shrink-0 w-10 h-10 rounded-2xl bg-emerald-500 flex items-center justify-center font-black text-sm">{currentUser.fullName[0]}</div>
            <div className="min-w-0">
               <p className="text-xs font-black truncate">{currentUser.fullName}</p>
               <p className="text-[9px] font-bold text-emerald-400/50 uppercase">Aktif Öğrenci</p>
            </div>
          </div>
          <button onClick={onLogout} className="w-full py-4 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-[20px] font-black transition-all text-[10px] tracking-widest uppercase">OTURUMU KAPAT</button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="lg:hidden flex justify-between items-center p-5 bg-white border-b z-30 sticky top-0 shadow-sm">
          <button onClick={() => setIsSidebarOpen(true)} className="w-11 h-11 flex items-center justify-center text-emerald-600 bg-emerald-50 rounded-2xl">
            <i className="fa-solid fa-bars-staggered"></i>
          </button>
          <span className="font-black text-emerald-600 tracking-tighter text-xl">EduPro</span>
          <div className="w-11"></div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 md:p-14 custom-scrollbar pb-24">
          {activeTab === 'tests' && (
            <div className="space-y-12 animate-in fade-in duration-500">
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div>
                  <h1 className="text-3xl md:text-5xl font-black text-slate-800 font-poppins tracking-tight">Sınavlarım</h1>
                  <p className="text-slate-400 text-base font-medium mt-1">Başarıya giden yolda ilk adımını at.</p>
                </div>
                <div className="bg-white p-3 rounded-[32px] shadow-[0_20px_40px_rgba(0,0,0,0.06)] border border-slate-100 flex items-center space-x-3 w-full max-w-md">
                  <input 
                    type="text" 
                    value={inviteCode} 
                    onChange={(e) => setInviteCode(e.target.value)} 
                    placeholder="Sınıf Kodu Gir" 
                    className="flex-1 bg-slate-50 px-6 py-4 rounded-[20px] outline-none font-black text-slate-900 text-xs tracking-widest uppercase" 
                  />
                  <button onClick={handleJoinClass} className="bg-slate-900 hover:bg-black text-white px-7 py-4 rounded-[20px] font-black text-xs active:scale-95 transition-all shadow-lg">KATIL</button>
                </div>
              </header>
              
              {message.text && (
                <div className={`p-5 rounded-[24px] text-xs font-bold border animate-in slide-in-from-top-4 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
                  <i className={`fa-solid ${message.type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'} mr-2`}></i> {message.text}
                </div>
              )}
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {availableTests.map(test => {
                  const taken = hasTakenTest(test.id);
                  const canTake = test.settings.allowMultipleAttempts || !taken;
                  return (
                    <div key={test.id} className="bg-white rounded-[44px] shadow-sm border border-slate-100 overflow-hidden flex flex-col group shadow-card-hover transition-all duration-500">
                      <div className="p-8 bg-slate-50/50 border-b relative">
                        {test.settings.visibility === TestVisibility.PRIVATE && (
                          <span className="absolute top-6 right-8 text-[9px] bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full font-black uppercase tracking-tighter">SINIF ÖZEL</span>
                        )}
                        <span className="text-[10px] font-black text-emerald-600 bg-white px-3 py-1.5 rounded-xl uppercase tracking-widest shadow-sm border border-slate-100">{test.lessonName}</span>
                        <h3 className="text-xl font-black text-slate-800 mt-5 line-clamp-1">{test.title}</h3>
                      </div>
                      <div className="p-8 flex-1 flex flex-col justify-between">
                        <div className="flex flex-wrap gap-4 mb-8">
                           <div className="bg-slate-50 px-4 py-2.5 rounded-2xl flex items-center text-[11px] font-black text-slate-500 uppercase tracking-tight">
                             <i className="fa-solid fa-list-check mr-2 text-emerald-500"></i> {test.questions.length} Soru
                           </div>
                           <div className={`px-4 py-2.5 rounded-2xl flex items-center text-[11px] font-black uppercase tracking-tight ${test.settings.allowMultipleAttempts ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                             <i className={`fa-solid ${test.settings.allowMultipleAttempts ? 'fa-rotate-right' : 'fa-lock'} mr-2`}></i> {test.settings.allowMultipleAttempts ? 'Sınırsız' : 'Tek Hak'}
                           </div>
                        </div>
                        <div>
                          {canTake ? (
                            <button onClick={() => onStartExam(test)} className="w-full py-5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-[24px] shadow-xl shadow-emerald-50 hover:shadow-emerald-200 active:scale-95 transition-all text-[11px] tracking-widest uppercase">BAŞLAT</button>
                          ) : (
                            <div className="w-full py-5 bg-slate-100 text-slate-400 font-black rounded-[24px] text-center text-xs border border-slate-200 cursor-not-allowed uppercase tracking-widest">
                              Tamamlandı
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {activeTab === 'results' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <h2 className="text-3xl font-black text-slate-800 font-poppins tracking-tight uppercase">Geçmiş Başarılarım</h2>
              <div className="bg-white rounded-[40px] shadow-[0_20px_40px_rgba(0,0,0,0.04)] border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left min-w-[600px]">
                    <thead className="bg-slate-50/50 border-b">
                      <tr>
                        <th className="px-10 py-6 text-[11px] font-black text-slate-400 uppercase tracking-widest">Sınav Bilgisi</th>
                        <th className="px-10 py-6 text-[11px] font-black text-slate-400 uppercase text-center tracking-widest">Performans</th>
                        <th className="px-10 py-6 text-[11px] font-black text-slate-400 uppercase text-right tracking-widest">Puan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {results.sort((a,b)=>b.timestamp - a.timestamp).map(r => (
                        <tr key={r.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-10 py-8">
                            <p className="font-black text-slate-700 text-base group-hover:text-emerald-600 transition-colors">{allTests.find(t => t.id === r.testId)?.title || 'Silinmiş Sınav'}</p>
                            <p className="text-[10px] text-slate-400 font-bold mt-1.5 uppercase tracking-tighter"><i className="fa-regular fa-calendar-check mr-2"></i> {new Date(r.timestamp).toLocaleDateString('tr-TR')}</p>
                          </td>
                          <td className="px-10 py-8 text-center">
                            <div className="flex flex-col items-center">
                              <span className="font-black text-emerald-600 text-sm tracking-widest">{r.correctCount} / {r.totalCount}</span>
                              <div className="w-20 h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${(r.correctCount / r.totalCount) * 100}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className="px-10 py-8 text-right font-black text-4xl text-emerald-600 tracking-tighter">{r.score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default StudentDashboard;
