
import React, { useState, useEffect } from 'react';
import { User, UserRole, ClassRoom, Test, TestResult } from './types';
import { getData, saveData } from './store';
import AuthScreen from './components/AuthScreen';
import TeacherDashboard from './components/TeacherDashboard';
import StudentDashboard from './components/StudentDashboard';
import ExamRunner from './components/ExamRunner';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => getData('edupro_current_user', null));
  const [activeExam, setActiveExam] = useState<Test | null>(null);

  useEffect(() => {
    saveData('edupro_current_user', user);
  }, [user]);

  const handleLogout = () => {
    setUser(null);
    setActiveExam(null);
  };

  const handleUserUpdate = (updatedUser: User) => {
    setUser(updatedUser);
    // Ayrıca genel kullanıcı listesini de güncelle
    const allUsers = getData<User[]>('edupro_users', []);
    const updatedAllUsers = allUsers.map(u => u.id === updatedUser.id ? updatedUser : u);
    saveData('edupro_users', updatedAllUsers);
  };

  if (activeExam) {
    return (
      <ExamRunner 
        test={activeExam} 
        user={user!} 
        onComplete={() => setActiveExam(null)}
        onCancel={() => setActiveExam(null)}
      />
    );
  }

  if (!user) {
    return <AuthScreen onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {user.role === UserRole.TEACHER ? (
        <TeacherDashboard user={user} onLogout={handleLogout} />
      ) : (
        <StudentDashboard 
          user={user} 
          onLogout={handleLogout} 
          onStartExam={setActiveExam}
          onUserUpdate={handleUserUpdate}
        />
      )}
    </div>
  );
};

export default App;
