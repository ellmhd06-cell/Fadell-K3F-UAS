import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Smartphone,
} from 'lucide-react';
import { useHRM } from '../context/HRMContext';
import { getInitials } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallButton';
import { StarkBrandLogo } from './StarkBrandLogo';

const HQ_PHOTO_SRC = '/src/assets/images/stark_headquarters_exterior_1796183208843.jpg';

export const LoginGateway: React.FC = () => {
  const {
    dataLoading,
    appMode,
    setAppMode,
    employees,
    loginBackoffice,
    loginEmployeeESS,
  } = useHRM();

  const [boEmail, setBoEmail] = useState('');
  const [boPassword, setBoPassword] = useState('');
  const [boError, setBoError] = useState('');
  const [showBoPass, setShowBoPass] = useState(false);

  const [essEmail, setEssEmail] = useState('');
  const [essPassword, setEssPassword] = useState('');
  const [essError, setEssError] = useState('');
  const [showEssPass, setShowEssPass] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleBoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBoError('');
    const res = loginBackoffice(boEmail, boPassword);
    if (!res.ok) setBoError(res.message || 'Gagal masuk ke Backoffice.');
  };

  const handleEssSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEssError('');
    const res = loginEmployeeESS(essEmail, essPassword);
    if (!res.ok) setEssError(res.message || 'Gagal masuk ke Mobile App Karyawan.');
  };

  const loginDemoAdmin = () => {
    setBoEmail('admin@stark.co.id');
    setBoPassword('starkadmin');
    setBoError('');
    const res = loginBackoffice('admin@stark.co.id', 'starkadmin');
    if (!res.ok) setBoError(res.message || 'Gagal masuk.');
  };

  const loginDemoEmployee = (email: string, password: string) => {
    setEssEmail(email);
    setEssPassword(password);
    setEssError('');
    const res = loginEmployeeESS(email, password);
    if (!res.ok) setEssError(res.message || 'Gagal masuk.');
  };

  return (
    <div
      className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-10"
      style={{
        backgroundImage:
          'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.18) 1px, transparent 0)',
        backgroundSize: '28px 28px',
      }}
    >
      {/* Mobile: 1 column max-w-[460px]; Desktop: 2 balanced columns max-w-6xl */}
      <main className="w-full max-w-[460px] lg:max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column (Mobile Single Column & Desktop Left Column): Login Card */}
        <section className="lg:col-span-6 flex flex-col justify-between gap-4">
          <div className="flex-1 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-center">
            {/* Futuristic Geometric Logo + Company Name */}
            <div className="flex flex-col items-center text-center pb-6 border-b border-slate-100">
              <StarkBrandLogo size="lg" showSubtitle align="center" />
            </div>

            {/* Portal Switch */}
            <div
              role="tablist"
              aria-label="Pilih Portal Masuk"
              className="mt-6 grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={appMode === 'mobile'}
                onClick={() => setAppMode('mobile')}
                className={`min-h-[42px] flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  appMode === 'mobile'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Mobile Karyawan</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={appMode === 'backoffice'}
                onClick={() => setAppMode('backoffice')}
                className={`min-h-[42px] flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  appMode === 'backoffice'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Backoffice Admin</span>
              </button>
            </div>

            {appMode === 'mobile' ? (
              <div className="mt-6 space-y-5">
                <form onSubmit={handleEssSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Karyawan
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={essEmail}
                        onChange={(e) => setEssEmail(e.target.value)}
                        placeholder="nama.karyawan@stark.co.id"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showEssPass ? 'text' : 'password'}
                        required
                        value={essPassword}
                        onChange={(e) => setEssPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEssPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Tampilkan kata sandi"
                      >
                        {showEssPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {essError && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      {essError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                  >
                    <span>Masuk Mobile App</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Quick Demo Employee Accounts Synced Real-Time */}
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-bold text-slate-700">
                      Akun Demo Karyawan (Klik untuk Masuk)
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {employees.length} akun
                    </span>
                  </div>

                  {dataLoading && employees.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-500">
                      Menghubungkan data real-time karyawan...
                    </div>
                  ) : employees.length === 0 ? (
                    <div className="py-3 text-center text-xs text-slate-500">
                      Belum ada data karyawan. Masuk ke Backoffice Admin untuk menambah karyawan.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                      {employees.map((emp) => (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => loginDemoEmployee(emp.email, emp.essPassword)}
                          className="w-full text-left rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/70 hover:border-indigo-300 px-3 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                              style={{ backgroundColor: emp.avatarColor || '#4F46E5' }}
                            >
                              {getInitials(emp.fullName)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {emp.fullName} · {emp.positionTitle}
                              </p>
                              <p className="text-[11px] text-slate-500 font-mono truncate">
                                {emp.email} / {emp.essPassword}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleBoSubmit} className="mt-6 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Administrator
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={boEmail}
                      onChange={(e) => setBoEmail(e.target.value)}
                      placeholder="admin@stark.co.id"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showBoPass ? 'text' : 'password'}
                      required
                      value={boPassword}
                      onChange={(e) => setBoPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowBoPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Tampilkan kata sandi"
                    >
                      {showBoPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {boError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {boError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span>Masuk Backoffice</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <button
                    type="button"
                    onClick={loginDemoAdmin}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50/70 hover:border-indigo-300 px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Masuk Demo Admin (admin@stark.co.id / starkadmin)</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Quiet Footer Actions */}
          <div className="flex items-center justify-between gap-3 px-2 text-xs text-slate-500">
            <span>Database Real-Time · Format DD-MMM-YYYY</span>
            <PWAInstallButton variant="compact" />
          </div>
        </section>

        {/* Desktop Right Column (Hidden on Mobile): Clean Realistic HQ Exterior Photo without Text Overlays */}
        <section className="hidden lg:block lg:col-span-6">
          <div className="h-full min-h-[580px] rounded-3xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
            {!imgFailed ? (
              <img
                src={HQ_PHOTO_SRC}
                alt="Eksterior gedung markas modern futuristik STARK Industries"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 flex items-center justify-center p-8">
                <Building2 className="w-16 h-16 text-indigo-300/60" />
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
