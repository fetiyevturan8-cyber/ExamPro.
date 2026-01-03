
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { generateId, getData, saveData } from '../store';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateEmail(email)) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    const users: User[] = getData('edupro_users', []);

    if (isLogin) {
      const found = users.find(u => u.email === email);
      if (found) {
        if (found.password === password) {
          onLogin(found);
        } else {
          setError('Hatalı şifre!');
        }
      } else {
        setError('Kullanıcı bulunamadı.');
      }
    } else {
      if (!fullName || !phone) {
        setError('Lütfen tüm alanları doldurun.');
        return;
      }
      
      if (users.some(u => u.email === email)) {
        setError('Bu e-posta zaten kullanımda.');
        return;
      }

      const newUser: User = {
        id: generateId(),
        email,
        fullName,
        phone,
        password,
        role,
        code: role === UserRole.TEACHER ? `TC-${generateId().slice(0, 4)}` : generateId(),
        enrolledClasses: []
      };

      users.push(newUser);
      saveData('edupro_users', users);
      onLogin(newUser);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500">
      <div className="bg-white/95 backdrop-blur-md p-6 md:p-10 rounded-3xl shadow-2xl w-full max-w-sm md:max-w-md animate-in fade-in zoom-in-95">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black font-poppins text-slate-800 tracking-tighter">EduPro</h1>
          <p className="text-slate-500 mt-2 text-sm font-medium italic">Eğitimin Güvenli Limanı</p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl mb-8 border border-slate-200">
          <button 
            onClick={() => setRole(UserRole.STUDENT)}
            className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${role === UserRole.STUDENT ? 'bg-white shadow-md text-emerald-600' : 'text-slate-400'}`}
          >
            Öğrenci
          </button>
          <button 
            onClick={() => setRole(UserRole.TEACHER)}
            className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${role === UserRole.TEACHER ? 'bg-white shadow-md text-indigo-600' : 'text-slate-400'}`}
          >
            Öğretmen
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Ad Soyad</label>
                <input 
                  required
                  type="text" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-900 font-bold"
                  placeholder="Adınız Soyadınız"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Telefon Numarası</label>
                <input 
                  required
                  type="tel" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-900 font-bold"
                  placeholder="5xx xxx xx xx"
                />
              </div>
            </>
          )}
          
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-posta</label>
            <input 
              required
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-900 font-bold"
              placeholder="e-posta@edupro.com"
            />
          </div>
          
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Şifre</label>
            <input 
              required
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-5 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-slate-900 font-bold"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 p-3 rounded-xl flex items-center space-x-2 animate-in slide-in-from-top-2">
              <i className="fa-solid fa-circle-exclamation text-red-500"></i>
              <p className="text-red-600 text-[10px] font-black uppercase">{error}</p>
            </div>
          )}

          <button 
            type="submit"
            className={`w-full py-4 rounded-2xl text-white font-black text-xs uppercase tracking-widest shadow-xl hover:shadow-2xl active:scale-95 transition-all mt-4 ${role === UserRole.TEACHER ? 'bg-indigo-600 shadow-indigo-100' : 'bg-emerald-600 shadow-emerald-100'}`}
          >
            {isLogin ? 'Giriş Yap' : 'Kayıt Ol'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button 
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            className="text-slate-400 text-[10px] font-black uppercase tracking-widest hover:text-indigo-600 transition-colors"
          >
            {isLogin ? 'Üye değil misin? Aramıza Katıl' : 'Zaten üye misin? Giriş Yap'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthScreen;
