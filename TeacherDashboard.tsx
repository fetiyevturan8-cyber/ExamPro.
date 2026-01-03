
import React, { useState, useEffect } from 'react';
import { User, ClassRoom, Test, TestStatus, TestVisibility, ExamMode, Question, TestResult, UserRole } from '../types';
import { generateId, getData, saveData } from '../store';
import { PLACEHOLDER_CERTIFICATES } from '../constants';

interface TeacherDashboardProps {
  user: User;
  onLogout: () => void;
}

const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'classes' | 'tests'>('overview');
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [allResults, setAllResults] = useState<TestResult[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // View States
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Modals
  const [showClassModal, setShowClassModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState<string | null>(null);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  
  // Forms
  const [newClassName, setNewClassName] = useState('');
  const [studentForm, setStudentForm] = useState({ firstName: '', lastName: '', grade: '', phone: '' });

  const initialTestState: Partial<Test> = {
    title: '',
    description: '',
    lessonName: '',
    questions: [],
    status: TestStatus.INACTIVE,
    settings: {
      mode: ExamMode.SEQUENTIAL,
      randomCount: 5,
      shuffleOptions: true,
      instantFeedback: false,
      allowMultipleAttempts: true,
      visibility: TestVisibility.PUBLIC,
      targetClassIds: [],
      certificates: { ...PLACEHOLDER_CERTIFICATES }
    }
  };

  const [testForm, setTestForm] = useState<Partial<Test>>(initialTestState);

  const loadData = () => {
    setClasses(getData<ClassRoom[]>('edupro_classes', []).filter(c => c.teacherId === user.id || c.coTeachers.includes(user.id)));
    setTests(getData<Test[]>('edupro_tests', []).filter(t => t.creatorId === user.id));
    setAllResults(getData<TestResult[]>('edupro_results', []));
    setAllUsers(getData<User[]>('edupro_users', []));
  };

  useEffect(() => { loadData(); }, [user.id]);

  const handleSaveTest = () => {
    if (!testForm.title) return alert('Lütfen sınav başlığı girin.');
    if (!testForm.questions || testForm.questions.length === 0) return alert('Lütfen en az bir soru ekleyin.');
    
    const allStoredTests = getData<Test[]>('edupro_tests', []);
    const testData = { ...testForm } as Test;

    if (editingTestId) {
      const updated = allStoredTests.map(t => t.id === editingTestId ? { ...t, ...testData } : t);
      saveData('edupro_tests', updated);
    } else {
      saveData('edupro_tests', [...allStoredTests, { ...testData, id: generateId(), creatorId: user.id, createdAt: Date.now() }]);
    }
    loadData();
    setShowTestModal(false);
    setEditingTestId(null);
  };

  const handleCreateClass = () => {
    if (!newClassName.trim()) return;
    const allClasses = getData<ClassRoom[]>('edupro_classes', []);
    const newClass: ClassRoom = {
      id: generateId(),
      name: newClassName.trim(),
      teacherId: user.id,
      inviteCode: generateId().slice(0, 6).toUpperCase(),
      students: [],
      coTeachers: []
    };
    saveData('edupro_classes', [...allClasses, newClass]);
    setNewClassName('');
    loadData();
    setShowClassModal(false);
  };

  const handleAddStudent = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!showAddStudentModal || !studentForm.firstName) return;
    
    const allClasses = getData<ClassRoom[]>('edupro_classes', []);
    const updatedClasses = allClasses.map(c => {
      if (c.id === showAddStudentModal) {
        return {
          ...c,
          students: [...c.students, { ...studentForm, id: generateId() } as any]
        };
      }
      return c;
    });
    
    saveData('edupro_classes', updatedClasses);
    setStudentForm({ firstName: '', lastName: '', grade: '', phone: '' });
    loadData();
    setShowAddStudentModal(null);
  };

  const toggleTargetClass = (classId: string) => {
    setTestForm(prev => {
      const currentIds = prev.settings?.targetClassIds || [];
      const newIds = currentIds.includes(classId) 
        ? currentIds.filter(id => id !== classId)
        : [...currentIds, classId];
      return {
        ...prev,
        settings: { ...prev.settings!, targetClassIds: newIds }
      };
    });
  };

  const renderStudentProfile = (studentId: string) => {
    const studentUser = allUsers.find(u => u.id === studentId);
    const studentResults = allResults.filter(r => r.studentId === studentId);
    
    if (!studentUser) return null;

    return (
      <div className="fixed inset-0 z-[150] flex items-center justify-end">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedStudentId(null)}></div>
        <div className="bg-white w-full max-w-xl h-full shadow-2xl animate-in slide-in-from-right duration-300 overflow-hidden flex flex-col">
          <header className="p-8 border-b flex justify-between items-start bg-slate-50">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-3xl bg-indigo-600 flex items-center justify-center text-white text-3xl font-black">{studentUser.fullName[0]}</div>
              <div>
                <h2 className="text-2xl font-black text-slate-800">{studentUser.fullName}</h2>
                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Öğrenci Karnesi</p>
              </div>
            </div>
            <button onClick={() => setSelectedStudentId(null)} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors">
              <i className="fa-solid fa-xmark"></i>
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-8">
            <section className="grid grid-cols-2 gap-4">
              <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
                <p className="text-[9px] font-black text-slate-400 uppercase mb-1">E-posta</p>
                <p className="text-sm font-bold text-slate-700">{studentUser.email}</p>
              </div>
              <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100">
                <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Telefon</p>
                <p className="text-sm font-bold text-slate-700">{studentUser.phone || 'Girilmemiş'}</p>
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center">
                <i className="fa-solid fa-chart-line mr-2"></i> Sınav Geçmişi
              </h3>
              <div className="space-y-3">
                {studentResults.length === 0 ? (
                  <p className="text-slate-400 text-sm italic py-4">Henüz bir sınava katılmamış.</p>
                ) : (
                  studentResults.sort((a,b) => b.timestamp - a.timestamp).map(res => (
                    <div key={res.id} className="bg-white border rounded-2xl p-4 flex justify-between items-center hover:border-indigo-200 transition-colors">
                      <div>
                        <p className="font-bold text-slate-800">{tests.find(t => t.id === res.testId)?.title || 'Genel Sınav'}</p>
                        <p className="text-[9px] text-slate-400 font-bold">{new Date(res.timestamp).toLocaleDateString('tr-TR')}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-xl font-black ${res.score >= 70 ? 'text-emerald-600' : 'text-amber-600'}`}>{res.score}</p>
                        <p className="text-[9px] font-black text-slate-400 uppercase">{res.correctCount} / {res.totalCount} Doğru</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  };

  const renderClassDetails = (classObj: ClassRoom) => {
    const studentUserIds = classObj.students.map(s => s.userId).filter(Boolean) as string[];
    const classResults = allResults.filter(r => studentUserIds.includes(r.studentId));
    const classTests = tests.filter(t => t.settings.targetClassIds.includes(classObj.id) || t.settings.visibility === TestVisibility.PUBLIC);

    return (
      <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <button onClick={() => setSelectedClassId(null)} className="text-indigo-600 font-black text-[10px] uppercase tracking-widest mb-2 flex items-center hover:translate-x-[-4px] transition-transform">
              <i className="fa-solid fa-arrow-left mr-2"></i> Geri Dön
            </button>
            <h2 className="text-3xl font-black text-slate-800">{classObj.name} Detayları</h2>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Sınıf Kodu: {classObj.inviteCode}</p>
          </div>
        </header>

        {/* Öğrenci Listesi */}
        <section className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 bg-slate-50 border-b flex justify-between items-center">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Sınıf Listesi</h3>
            <span className="bg-indigo-600 text-white px-3 py-1 rounded-full text-[10px] font-black">{classObj.students.length} ÖĞRENCİ</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-white border-b text-[9px] font-black text-slate-400 uppercase tracking-widest">
                <tr>
                  <th className="px-6 py-4">Öğrenci</th>
                  <th className="px-6 py-4">Sınıf/Şube</th>
                  <th className="px-6 py-4 text-center">Sınav Sayısı</th>
                  <th className="px-6 py-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {classObj.students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs">{s.firstName[0]}</div>
                        <span className="font-bold text-slate-700">{s.firstName} {s.lastName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">{s.grade || '-'}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-black text-indigo-600">{allResults.filter(r => r.studentId === s.userId).length}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => s.userId && setSelectedStudentId(s.userId)}
                        className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-3 py-2 rounded-lg hover:bg-indigo-600 hover:text-white transition-all uppercase"
                      >
                        Karnesini Gör
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Sınav Performansları */}
        <div className="space-y-6">
          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest border-b pb-2">Atanan Sınavlar</h3>
          {classTests.map(test => {
            const testResults = classResults.filter(r => r.testId === test.id);
            return (
              <div key={test.id} className="bg-white rounded-[32px] shadow-sm border p-6 flex justify-between items-center group hover:border-indigo-200 transition-all">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl"><i className="fa-solid fa-file-invoice"></i></div>
                  <div>
                    <h4 className="font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{test.title}</h4>
                    <p className="text-[9px] text-slate-400 font-black uppercase">{test.lessonName} • {testResults.length} Katılım</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-indigo-600">%{testResults.length ? Math.round(testResults.reduce((a,b)=>a+b.score,0)/testResults.length) : '0'}</p>
                  <p className="text-[8px] font-black text-slate-400 uppercase">SINIF ORTALAMASI</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {selectedStudentId && renderStudentProfile(selectedStudentId)}

      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 w-72 bg-indigo-950 text-white flex flex-col shadow-2xl z-50 transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-8">
          <h2 className="text-2xl font-black font-poppins tracking-tighter">EduPro <span className="text-indigo-400">Pro</span></h2>
          <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400/60 mt-1">Öğretmen Paneli</p>
        </div>
        <nav className="flex-1 px-4 space-y-1">
          {[
            { id: 'overview', icon: 'fa-gauge-high', label: 'Genel Bakış' },
            { id: 'classes', icon: 'fa-chalkboard-user', label: 'Sınıflarım' },
            { id: 'tests', icon: 'fa-file-circle-check', label: 'Sınav Bankası' }
          ].map(item => (
            <button 
              key={item.id} 
              onClick={() => { setActiveTab(item.id as any); setSelectedClassId(null); setIsSidebarOpen(false); }} 
              className={`w-full flex items-center space-x-4 px-5 py-4 rounded-2xl transition-all font-bold ${activeTab === item.id ? 'bg-indigo-600 shadow-xl text-white' : 'text-indigo-300 hover:bg-white/5'}`}
            >
              <i className={`fa-solid ${item.icon} w-5`}></i><span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-6 border-t border-white/5">
          <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-2xl mb-4 overflow-hidden">
            <div className="shrink-0 w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center font-black">{user.fullName[0]}</div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{user.fullName}</p>
              <p className="text-[9px] font-black text-indigo-400">ID: {user.code}</p>
            </div>
          </div>
          <button onClick={onLogout} className="w-full py-3 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-xl font-black transition-all text-[10px] tracking-widest uppercase">GÜVENLİ ÇIKIŞ</button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="lg:hidden flex justify-between items-center p-4 bg-white border-b sticky top-0 z-30">
          <button onClick={() => setIsSidebarOpen(true)} className="w-10 h-10 flex items-center justify-center text-slate-600 bg-slate-50 rounded-xl">
            <i className="fa-solid fa-bars-staggered"></i>
          </button>
          <span className="font-black text-indigo-600 text-sm">EduPro</span>
          <div className="w-10"></div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-10 custom-scrollbar">
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in">
              <header>
                <h1 className="text-2xl md:text-4xl font-black text-slate-800 font-poppins">Hoş Geldiniz, {user.fullName.split(' ')[0]}!</h1>
                <p className="text-slate-500 text-sm font-medium">Platformdaki genel durumunuz aşağıdadır.</p>
              </header>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
                {[ 
                  { l: 'Aktif Sınıf', v: classes.length, i: 'fa-school', c: 'indigo' }, 
                  { l: 'Atanan Sınav', v: tests.filter(t=>t.status===TestStatus.ACTIVE).length, i: 'fa-paper-plane', c: 'emerald' }, 
                  { l: 'Toplam Öğrenci', v: classes.reduce((a,b)=>a+b.students.length,0), i: 'fa-users', c: 'amber' } 
                ].map((s, idx) => (
                  <div key={idx} className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-6">
                    <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-${s.c}-50 text-${s.c}-600 flex items-center justify-center text-xl`}><i className={`fa-solid ${s.i}`}></i></div>
                    <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.l}</p><p className="text-2xl md:text-3xl font-black text-slate-800">{s.v}</p></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'classes' && (
            selectedClassId ? (
              renderClassDetails(classes.find(c => c.id === selectedClassId)!)
            ) : (
              <div className="space-y-6 animate-in fade-in">
                <header className="flex justify-between items-center">
                  <h2 className="text-2xl md:text-3xl font-black text-slate-800">Sınıflarım</h2>
                  <button onClick={() => setShowClassModal(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black shadow-lg text-sm active:scale-95 transition-transform">Sınıf Kur</button>
                </header>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
                  {classes.map(c => (
                    <div key={c.id} className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden flex flex-col group hover:shadow-xl transition-all">
                      <div className="p-6 bg-indigo-600 text-white flex justify-between items-start">
                        <div>
                          <h3 className="text-xl font-black truncate max-w-[180px]">{c.name}</h3>
                          <p className="text-indigo-200 text-[10px] font-black tracking-widest uppercase">Kod: {c.inviteCode}</p>
                        </div>
                        <button onClick={() => setSelectedClassId(c.id)} className="bg-white/20 p-3 rounded-xl hover:bg-white text-indigo-600 transition-all active:scale-90">
                          <i className="fa-solid fa-chart-pie"></i>
                        </button>
                      </div>
                      <div className="p-6 flex justify-between items-center">
                        <div className="text-slate-500 font-bold text-xs"><i className="fa-solid fa-user-graduate mr-1 text-indigo-500"></i> {c.students.length} Öğrenci</div>
                        <div className="flex gap-2">
                          <button onClick={() => setShowAddStudentModal(c.id)} className="text-indigo-600 font-black text-[10px] bg-indigo-50 px-3 py-2 rounded-lg active:bg-indigo-100 uppercase">+ Manuel Ekle</button>
                          <button onClick={() => setSelectedClassId(c.id)} className="text-slate-600 font-black text-[10px] bg-slate-100 px-3 py-2 rounded-lg active:bg-slate-200 uppercase">Detaylar</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          {activeTab === 'tests' && (
            <div className="space-y-6 animate-in fade-in">
              <header className="flex justify-between items-center">
                <h2 className="text-2xl md:text-3xl font-black text-slate-800">Sınav Bankası</h2>
                <button onClick={() => { setEditingTestId(null); setTestForm(initialTestState); setShowTestModal(true); }} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black shadow-lg text-sm active:scale-95 transition-transform">Sınav Tasarla</button>
              </header>
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden overflow-x-auto">
                <table className="w-full text-left min-w-[600px]">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Sınav</th>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase text-center">Durum</th>
                      <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase text-right">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {tests.map(test => (
                      <tr key={test.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4">
                          <div className="font-black text-slate-700 text-sm">{test.title}</div>
                          <div className="text-[9px] font-bold text-indigo-400 uppercase">{test.lessonName}</div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button onClick={() => {
                            const updated = getData<Test[]>('edupro_tests', []).map(t => t.id === test.id ? {...t, status: t.status === TestStatus.ACTIVE ? TestStatus.INACTIVE : TestStatus.ACTIVE} : t);
                            saveData('edupro_tests', updated); loadData();
                          }} className={`px-3 py-1 rounded-lg text-[8px] font-black transition-all ${test.status === TestStatus.ACTIVE ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                            {test.status === TestStatus.ACTIVE ? 'YAYINDA' : 'TASLAK'}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right space-x-1">
                          <button onClick={() => { setTestForm(test); setEditingTestId(test.id); setShowTestModal(true); }} className="p-2 bg-amber-50 text-amber-600 rounded-lg active:scale-90"><i className="fa-solid fa-pen text-xs"></i></button>
                          <button onClick={() => { if(confirm('Silinsin mi?')) { saveData('edupro_tests', getData<Test[]>('edupro_tests', []).filter(t=>t.id!==test.id)); loadData(); }}} className="p-2 bg-red-50 text-red-500 rounded-lg active:scale-90"><i className="fa-solid fa-trash-can text-xs"></i></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Advanced Test Settings Modal */}
      {showTestModal && (
        <div className="fixed inset-0 z-[100] bg-slate-50 flex flex-col md:inset-4 md:rounded-[40px] md:shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5">
          <header className="bg-white border-b p-4 md:p-6 flex justify-between items-center px-4 md:px-12">
            <h2 className="text-lg md:text-2xl font-black text-slate-800">Sınav Tasarımı</h2>
            <div className="flex space-x-2">
              <button onClick={() => setShowTestModal(false)} className="px-4 py-2 text-xs font-black text-slate-400">VAZGEÇ</button>
              <button onClick={handleSaveTest} className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all">KAYDET</button>
            </div>
          </header>
          
          <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
            <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Side: General Info & Questions */}
              <div className="lg:col-span-2 space-y-8">
                <section className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
                  <h3 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Genel Bilgiler</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input value={testForm.title} onChange={e => setTestForm({...testForm, title: e.target.value})} placeholder="Sınav Başlığı" className="p-4 bg-slate-50 border rounded-xl font-bold w-full outline-none" />
                    <input value={testForm.lessonName} onChange={e => setTestForm({...testForm, lessonName: e.target.value})} placeholder="Ders Branşı" className="p-4 bg-slate-50 border rounded-xl font-bold w-full outline-none" />
                  </div>
                </section>

                <section className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Soru Listesi ({testForm.questions?.length || 0})</h3>
                    <button onClick={() => setTestForm(p => ({ ...p, questions: [...(p.questions || []), { id: generateId(), text: '', options: ['', '', '', ''], correctIndex: 0 }] }))} className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl font-black text-[10px] uppercase">+ Yeni Soru</button>
                  </div>
                  <div className="space-y-6">
                    {testForm.questions?.map((q, qIdx) => (
                      <div key={q.id} className="p-6 bg-slate-50 rounded-2xl border border-slate-200 relative space-y-4">
                        <button onClick={() => setTestForm(p => ({ ...p, questions: (p.questions || []).filter(i => i.id !== q.id) }))} className="absolute top-4 right-4 text-red-400"><i className="fa-solid fa-trash-can"></i></button>
                        <textarea value={q.text} onChange={e => { const u = [...(testForm.questions || [])]; u[qIdx].text = e.target.value; setTestForm(p => ({ ...p, questions: u })); }} placeholder="Soru metni..." className="w-full p-4 bg-white border rounded-xl font-bold text-sm outline-none" rows={2} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {q.options.map((opt, oIdx) => (
                            <div key={oIdx} className={`flex items-center space-x-2 p-3 rounded-xl border ${q.correctIndex === oIdx ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-100'}`}>
                              <input type="radio" checked={q.correctIndex === oIdx} onChange={() => { const u = [...(testForm.questions || [])]; u[qIdx].correctIndex = oIdx; setTestForm(p => ({ ...p, questions: u })); }} className="w-4 h-4 accent-emerald-600" />
                              <input value={opt} onChange={e => { const u = [...(testForm.questions || [])]; u[qIdx].options[oIdx] = e.target.value; setTestForm(p => ({ ...p, questions: u })); }} placeholder={`Seçenek ${oIdx + 1}`} className="flex-1 bg-transparent font-bold text-xs outline-none" />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right Side: Advanced Settings */}
              <div className="space-y-6">
                <section className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-6 sticky top-0">
                  <h3 className="text-[11px] font-black text-slate-800 uppercase tracking-widest border-b pb-4">Gelişmiş Ayarlar</h3>
                  
                  {/* Visibility Settings */}
                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Görünürlük</p>
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                      <button 
                        onClick={() => setTestForm(prev => ({ ...prev, settings: { ...prev.settings!, visibility: TestVisibility.PUBLIC } }))}
                        className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${testForm.settings?.visibility === TestVisibility.PUBLIC ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                      >
                        Herkese Açık
                      </button>
                      <button 
                        onClick={() => setTestForm(prev => ({ ...prev, settings: { ...prev.settings!, visibility: TestVisibility.PRIVATE } }))}
                        className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${testForm.settings?.visibility === TestVisibility.PRIVATE ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                      >
                        Özel (Sınıf)
                      </button>
                    </div>
                    
                    {testForm.settings?.visibility === TestVisibility.PRIVATE && (
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
                        <p className="text-[9px] font-black text-indigo-600 uppercase">Sınıf Seçimi</p>
                        <div className="max-h-40 overflow-y-auto space-y-2 custom-scrollbar pr-2">
                          {classes.map(c => (
                            <label key={c.id} className="flex items-center space-x-3 cursor-pointer group">
                              <input 
                                type="checkbox" 
                                checked={testForm.settings?.targetClassIds.includes(c.id)} 
                                onChange={() => toggleTargetClass(c.id)}
                                className="w-4 h-4 accent-indigo-600"
                              />
                              <span className="text-xs font-bold text-slate-600 group-hover:text-indigo-600">{c.name}</span>
                            </label>
                          ))}
                          {classes.length === 0 && <p className="text-[9px] text-slate-400 italic">Henüz sınıfınız yok.</p>}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Attempts Setting */}
                  <div className="space-y-3 pt-4 border-t">
                    <div className="flex justify-between items-center">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Giriş Sınırı</p>
                      <button 
                        onClick={() => setTestForm(prev => ({ ...prev, settings: { ...prev.settings!, allowMultipleAttempts: !prev.settings?.allowMultipleAttempts } }))}
                        className={`w-12 h-6 rounded-full transition-colors relative ${testForm.settings?.allowMultipleAttempts ? 'bg-emerald-500' : 'bg-slate-300'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${testForm.settings?.allowMultipleAttempts ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>
                    <p className="text-[9px] text-slate-400 font-medium">
                      {testForm.settings?.allowMultipleAttempts ? 'Öğrenciler sınavı birden fazla kez çözebilir.' : 'Öğrenciler bu sınava sadece 1 kez girebilir.'}
                    </p>
                  </div>

                  {/* Instant Feedback Setting */}
                  <div className="space-y-3 pt-4 border-t">
                    <div className="flex justify-between items-center">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Anlık Geri Bildirim</p>
                      <button 
                        onClick={() => setTestForm(prev => ({ ...prev, settings: { ...prev.settings!, instantFeedback: !prev.settings?.instantFeedback } }))}
                        className={`w-12 h-6 rounded-full transition-colors relative ${testForm.settings?.instantFeedback ? 'bg-emerald-500' : 'bg-slate-300'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${testForm.settings?.instantFeedback ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>
                    <p className="text-[9px] text-slate-400 font-medium">İşaretlendiği anda doğru cevabı göster.</p>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Class Modal */}
      {showClassModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-black mb-6 text-slate-800">Yeni Sınıf Oluştur</h3>
            <input value={newClassName} onChange={e => setNewClassName(e.target.value)} placeholder="Sınıf Adı (Örn: 10-B)" className="w-full p-4 bg-slate-50 border rounded-xl font-bold mb-6 outline-none" />
            <div className="flex space-x-4">
              <button onClick={() => setShowClassModal(false)} className="flex-1 font-black text-slate-400">İPTAL</button>
              <button onClick={handleCreateClass} className="flex-1 py-4 bg-indigo-600 text-white rounded-xl font-black shadow-lg">OLUŞTUR</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-black mb-6 text-slate-800">Manuel Kayıt</h3>
            <div className="space-y-4">
              <input value={studentForm.firstName} onChange={e => setStudentForm({...studentForm, firstName: e.target.value})} placeholder="Ad Soyad" className="w-full p-4 bg-slate-50 border rounded-xl font-bold" />
              <input value={studentForm.grade} onChange={e => setStudentForm({...studentForm, grade: e.target.value})} placeholder="Sınıf/Şube" className="w-full p-4 bg-slate-50 border rounded-xl font-bold" />
              <div className="flex space-x-3 pt-4">
                <button onClick={() => setShowAddStudentModal(null)} className="flex-1 font-black text-slate-400">İPTAL</button>
                <button onClick={handleAddStudent} className="flex-1 py-4 bg-indigo-600 text-white rounded-xl font-black shadow-lg">KAYDET</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
