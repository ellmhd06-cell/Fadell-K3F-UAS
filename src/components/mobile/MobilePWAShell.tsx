import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Clock,
  FileBarChart2,
  Home,
  LogOut,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useHRM } from '../../context/HRMContext';
import { LeaveType } from '../../types/hrm';
import {
  formatDisplayDate,
  formatDuration,
  formatRupiah,
  formatTimeHHMM,
  getMonthDateRange,
  toDateKey,
} from '../../utils/formatters';
import { EmployeeAvatar } from '../EmployeeAvatar';
import { PWAInstallButton } from '../PWAInstallButton';
import { StarkBrandLogo } from '../StarkBrandLogo';
import { SelfieCaptureModal } from './SelfieCaptureModal';

type MobileTab = 'beranda' | 'presensi' | 'cuti' | 'laporan' | 'profil';

const BOTTOM_TABS: { id: MobileTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'presensi', label: 'Presensi', icon: Camera },
  { id: 'cuti', label: 'Cuti', icon: CalendarPlus },
  { id: 'laporan', label: 'Laporan', icon: FileBarChart2 },
  { id: 'profil', label: 'Profil', icon: User },
];

export const MobilePWAShell: React.FC = () => {
  const {
    essEmployee,
    logoutEmployeeESS,
    workSchedule,
    attendance,
    leaveRequests,
    payrollRecords,
    notifications,
    latestBannerNotification,
    dismissBannerNotification,
    pushPermission,
    enablePushNotifications,
    clockInSelfie,
    clockOutSelfie,
    submitLeaveRequest,
    markNotificationRead,
  } = useHRM();

  const [activeTab, setActiveTab] = useState<MobileTab>('beranda');
  const [selfieModalMode, setSelfieModalMode] = useState<'clock-in' | 'clock-out' | null>(null);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);

  // Leave form state
  const todayKey = toDateKey(new Date());
  const [leaveType, setLeaveType] = useState<LeaveType>('Cuti Tahunan');
  const [startDateInput, setStartDateInput] = useState(todayKey);
  const [endDateInput, setEndDateInput] = useState(todayKey);
  const [reason, setReason] = useState('');
  const [leaveBusy, setLeaveBusy] = useState(false);
  const [leaveSentMsg, setLeaveSentMsg] = useState('');

  const monthRange = useMemo(() => getMonthDateRange(new Date()), []);
  const empId = essEmployee?.id || '';
  const empDailyRate = essEmployee?.dailyRate || 0;

  const myAttendance = useMemo(
    () => (empId ? attendance.filter((a) => a.employeeId === empId) : []),
    [attendance, empId]
  );

  const todayRecord = useMemo(
    () => myAttendance.find((a) => a.dateKey === todayKey) || null,
    [myAttendance, todayKey]
  );

  const monthAttendance = useMemo(
    () =>
      myAttendance.filter(
        (a) => a.dateKey >= monthRange.startKey && a.dateKey <= monthRange.endKey
      ),
    [myAttendance, monthRange]
  );

  const daysWorkedThisMonth = useMemo(
    () => new Set(monthAttendance.map((a) => a.dateKey)).size,
    [monthAttendance]
  );

  const estimatedEarningsThisMonth = daysWorkedThisMonth * empDailyRate;

  const myLeaves = useMemo(
    () => (empId ? leaveRequests.filter((l) => l.employeeId === empId) : []),
    [leaveRequests, empId]
  );

  const myPayrolls = useMemo(
    () => (empId ? payrollRecords.filter((p) => p.employeeId === empId) : []),
    [payrollRecords, empId]
  );

  const myNotifications = useMemo(
    () => (empId ? notifications.filter((n) => n.employeeId === empId) : []),
    [notifications, empId]
  );

  const unreadNotifCount = useMemo(
    () => myNotifications.filter((n) => !n.isRead).length,
    [myNotifications]
  );

  if (!essEmployee) return null;

  const handleSelfieConfirm = async (photoDataUrl: string) => {
    if (selfieModalMode === 'clock-in') {
      await clockInSelfie(essEmployee, photoDataUrl);
    } else if (selfieModalMode === 'clock-out' && todayRecord) {
      await clockOutSelfie(todayRecord, photoDataUrl);
    }
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 3) return;
    setLeaveBusy(true);
    setLeaveSentMsg('');
    try {
      await submitLeaveRequest(essEmployee, {
        leaveType,
        startDateInput,
        endDateInput,
        reason,
      });
      setReason('');
      setLeaveSentMsg('Pengajuan cuti terkirim ke Backoffice. Notifikasi otomatis dikirim saat disetujui.');
      setTimeout(() => setLeaveSentMsg(''), 4000);
    } finally {
      setLeaveBusy(false);
    }
  };

  const canClockIn = !todayRecord;
  const canClockOut = Boolean(todayRecord && !todayRecord.clockOutTime);
  const completedToday = Boolean(todayRecord && todayRecord.clockOutTime);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Compact Sticky Top Bar (<= 56px) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <StarkBrandLogo size="sm" />

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNotifDrawerOpen(true)}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Buka notifikasi"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Live Push Notification In-App Toast */}
      {latestBannerNotification && (
        <div className="max-w-5xl w-full mx-auto px-4 pt-3">
          <div className="rounded-2xl bg-slate-900 text-white p-4 shadow-lg flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold">{latestBannerNotification.title}</p>
                <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
                  {latestBannerNotification.message}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void markNotificationRead(latestBannerNotification.id);
                      dismissBannerNotification();
                      setActiveTab('cuti');
                    }}
                    className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                  >
                    Lihat Detail
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void markNotificationRead(latestBannerNotification.id);
                dismissBannerNotification();
              }}
              className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Scrollable Content (Bottom Padding for Fixed Nav) */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-5 pb-24 space-y-5">
        {activeTab === 'beranda' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Fintech Wallet / Salary Card */}
            <section className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-6 shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-indigo-100">
                    Halo, {essEmployee.fullName}
                  </p>
                  <p className="mt-0.5 text-xs text-indigo-200">
                    {essEmployee.positionTitle} · {essEmployee.employeeCode}
                  </p>
                </div>
                <EmployeeAvatar
                  fullName={essEmployee.fullName}
                  seedKey={essEmployee.employeeCode || essEmployee.id}
                  avatarColor={essEmployee.avatarColor}
                  sizeClass="w-11 h-11"
                  roundedClass="rounded-2xl"
                  ringClass="ring-2 ring-white/30"
                />
              </div>

              <div className="mt-6">
                <p className="text-xs text-indigo-200">
                  Estimasi Gaji Bulan Ini ({monthRange.startDisplay} – {monthRange.endDisplay})
                </p>
                <p className="mt-1 font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                  {formatRupiah(estimatedEarningsThisMonth)}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/15 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-indigo-200">Tarif Harian</p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums">
                    {formatRupiah(essEmployee.dailyRate)}
                  </p>
                </div>
                <div>
                  <p className="text-indigo-200">Hari Masuk</p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums">
                    {daysWorkedThisMonth} hari
                  </p>
                </div>
                <div>
                  <p className="text-indigo-200">Jam Kerja</p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums">
                    {workSchedule ? `${workSchedule.clockInTime}–${workSchedule.clockOutTime}` : '08:00–17:00'}
                  </p>
                </div>
              </div>
            </section>

            {/* Primary Clock-In / Clock-Out Fintech Action Card */}
            <section className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Presensi Hari Ini</span>
                  <span className="text-xs font-mono font-semibold text-slate-700">
                    {formatDisplayDate(new Date())}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-slate-900">
                      {canClockIn
                        ? 'Belum Clock-In'
                        : canClockOut
                        ? `Aktif Bekerja sejak ${todayRecord?.clockInTime}`
                        : 'Presensi Hari Ini Selesai'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {canClockIn
                        ? 'Ambil foto selfie untuk mencatat kehadiran dan gaji hari ini.'
                        : canClockOut
                        ? `Status masuk: ${todayRecord?.status}`
                        : `Masuk ${todayRecord?.clockInTime} · Pulang ${todayRecord?.clockOutTime}`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                {canClockIn && (
                  <button
                    type="button"
                    onClick={() => setSelfieModalMode('clock-in')}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Clock-In Selfie</span>
                  </button>
                )}

                {canClockOut && (
                  <button
                    type="button"
                    onClick={() => setSelfieModalMode('clock-out')}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Clock-Out Selfie</span>
                  </button>
                )}

                {completedToday && (
                  <div className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Durasi Kerja: {formatDuration(todayRecord?.workMinutes || 0)}</span>
                  </div>
                )}
              </div>
            </section>

            {/* Quick Summary Feed */}
            <section className="lg:col-span-12 rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Aktivitas Kehadiran Terbaru
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('laporan')}
                  className="text-xs font-semibold text-indigo-600 cursor-pointer"
                >
                  Semua Laporan
                </button>
              </div>
              {myAttendance.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Belum ada riwayat presensi. Lakukan Clock-In pertama Anda hari ini.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myAttendance.slice(0, 4).map((rec) => (
                    <div key={rec.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={rec.clockInPhoto}
                          alt={rec.displayDate}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 font-mono">
                            {rec.displayDate}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            Masuk {rec.clockInTime} · Pulang {rec.clockOutTime || '—'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                          +{formatRupiah(essEmployee.dailyRate)}
                        </p>
                        <p
                          className={`text-[11px] font-semibold ${
                            rec.status === 'Hadir' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {rec.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'presensi' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-indigo-600">Selfie Attendance</p>
                <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                  Presensi Clock-In &amp; Clock-Out
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Jadwal aktif: {workSchedule ? workSchedule.activeDays.join(', ') : 'Senin–Jumat'} ·{' '}
                  {workSchedule ? `${workSchedule.clockInTime}–${workSchedule.clockOutTime}` : '08:00–17:00'}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500">Jam Masuk</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {todayRecord?.clockInTime || '--:--'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jam Pulang</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {todayRecord?.clockOutTime || '--:--'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!canClockIn}
                  onClick={() => setSelfieModalMode('clock-in')}
                  className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{canClockIn ? 'Clock-In Selfie' : 'Sudah Clock-In'}</span>
                </button>

                <button
                  type="button"
                  disabled={!canClockOut}
                  onClick={() => setSelfieModalMode('clock-out')}
                  className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>
                    {completedToday
                      ? 'Sudah Clock-Out'
                      : canClockOut
                      ? 'Clock-Out Selfie'
                      : 'Clock-Out'}
                  </span>
                </button>
              </div>
            </section>

            <section className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Bukti Selfie Hari Ini ({formatDisplayDate(new Date())})
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Foto Clock-In</p>
                  <div className="aspect-[4/3] rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                    {todayRecord?.clockInPhoto ? (
                      <img
                        src={todayRecord.clockInPhoto}
                        alt="Selfie masuk"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">Belum ada foto</span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">Foto Clock-Out</p>
                  <div className="aspect-[4/3] rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                    {todayRecord?.clockOutPhoto ? (
                      <img
                        src={todayRecord.clockOutPhoto}
                        alt="Selfie pulang"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">Belum ada foto</span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'cuti' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Leave Request Form */}
            <section className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Ajukan Cuti / Izin
                </h2>
                {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={enablePushNotifications}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    Aktifkan Push Notifikasi
                  </button>
                )}
              </div>

              <form onSubmit={handleLeaveSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis Pengajuan
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:border-indigo-600"
                  >
                    <option value="Cuti Tahunan">Cuti Tahunan</option>
                    <option value="Sakit">Sakit</option>
                    <option value="Izin Khusus">Izin Khusus</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mulai ({formatDisplayDate(startDateInput)})
                    </label>
                    <input
                      type="date"
                      required
                      value={startDateInput}
                      onChange={(e) => setStartDateInput(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-xs font-mono focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Selesai ({formatDisplayDate(endDateInput)})
                    </label>
                    <input
                      type="date"
                      required
                      min={startDateInput}
                      value={endDateInput}
                      onChange={(e) => setEndDateInput(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-xs font-mono focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alasan Pengajuan
                  </label>
                  <textarea
                    required
                    minLength={3}
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Jelaskan keperluan cuti Anda..."
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:border-indigo-600"
                  />
                </div>

                {leaveSentMsg && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                    {leaveSentMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={leaveBusy}
                  className="w-full min-h-[48px] rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {leaveBusy ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Cuti'}
                </button>
              </form>
            </section>

            {/* Leave History */}
            <section className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Riwayat Pengajuan Cuti ({myLeaves.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Push: {pushPermission === 'granted' ? 'Aktif' : 'In-App'}
                </span>
              </div>

              {myLeaves.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  Belum ada riwayat pengajuan cuti.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myLeaves.map((lv) => (
                    <div key={lv.id} className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">{lv.leaveType}</span>
                        <span
                          className={`text-xs font-bold ${
                            lv.status === 'Disetujui'
                              ? 'text-emerald-700'
                              : lv.status === 'Ditolak'
                              ? 'text-red-600'
                              : 'text-amber-700'
                          }`}
                        >
                          {lv.status}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-indigo-600">
                        {lv.startDate} – {lv.endDate} ({lv.totalDays} hari)
                      </p>
                      <p className="text-xs text-slate-600">{lv.reason}</p>
                      {lv.reviewNote && (
                        <p className="text-xs text-slate-500 pt-1">
                          Catatan HR ({lv.reviewedBy}): {lv.reviewNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'laporan' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Hadir Bulan Ini</p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {daysWorkedThisMonth} hari
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Tepat Waktu</p>
                <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                  {monthAttendance.filter((a) => a.status === 'Hadir').length}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Terlambat</p>
                <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                  {monthAttendance.filter((a) => a.status === 'Terlambat').length}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Total Jam Kerja</p>
                <p className="mt-1 font-mono text-2xl font-bold text-indigo-600 tabular-nums">
                  {formatDuration(monthAttendance.reduce((acc, a) => acc + (a.workMinutes || 0), 0))}
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  Laporan Presensi Lengkap ({myAttendance.length} Catatan)
                </h2>
              </div>
              {myAttendance.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  Belum ada catatan kehadiran.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myAttendance.map((rec) => (
                    <div key={rec.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={rec.clockInPhoto}
                          alt={rec.displayDate}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 font-mono">
                            {rec.displayDate}
                          </p>
                          <p className="text-xs text-slate-600 font-mono tabular-nums">
                            In {rec.clockInTime} · Out {rec.clockOutTime || '—'} ·{' '}
                            {rec.workMinutes > 0 ? formatDuration(rec.workMinutes) : 'Berjalan'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          rec.status === 'Hadir' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'profil' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Biodata Card */}
            <section className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 space-y-5">
              <div className="flex items-center gap-4">
                <EmployeeAvatar
                  fullName={essEmployee.fullName}
                  seedKey={essEmployee.employeeCode || essEmployee.id}
                  avatarColor={essEmployee.avatarColor}
                  sizeClass="w-16 h-16"
                  roundedClass="rounded-2xl"
                  textClass="text-lg"
                  ringClass="ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                    {essEmployee.fullName}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {essEmployee.positionTitle} · {essEmployee.department}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">NIP / Kode</span>
                  <span className="font-mono font-semibold text-slate-900">{essEmployee.employeeCode}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Email Login ESS</span>
                  <span className="font-mono text-slate-900 truncate">{essEmployee.email}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">No. Telepon</span>
                  <span className="font-mono text-slate-900">{essEmployee.phone}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Tanggal Bergabung</span>
                  <span className="font-mono text-slate-900">{essEmployee.joinDate}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Status Kepegawaian</span>
                  <span className="font-semibold text-emerald-700">{essEmployee.status}</span>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <PWAInstallButton variant="full" />
                <button
                  type="button"
                  onClick={logoutEmployeeESS}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar Akun Karyawan</span>
                </button>
              </div>
            </section>

            {/* Gaji & Slip Payroll Card */}
            <section className="lg:col-span-6 rounded-3xl bg-white border border-slate-200 p-6 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Informasi Gaji &amp; Slip Payroll
                  </h3>
                  <p className="text-xs text-slate-500">Skema harian berdasarkan catatan masuk.</p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Tarif Gaji Harian</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatRupiah(essEmployee.dailyRate)}/hari
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Hari Masuk Bulan Berjalan</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {daysWorkedThisMonth} hari
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm">
                  <span className="font-semibold text-slate-800">Akumulasi Berjalan</span>
                  <span className="font-mono font-bold text-indigo-600 tabular-nums">
                    {formatRupiah(estimatedEarningsThisMonth)}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-3">
                  Riwayat Slip Payroll Resmi ({myPayrolls.length})
                </h4>
                {myPayrolls.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                    Belum ada slip payroll yang diterbitkan HR untuk Anda.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                    {myPayrolls.map((pay) => (
                      <div key={pay.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-slate-900 font-mono">
                            {pay.periodStart} – {pay.periodEnd}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {pay.daysWorked} hari × {formatRupiah(pay.dailyRate)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                            {formatRupiah(pay.totalPay)}
                          </p>
                          <p
                            className={`text-[11px] font-semibold ${
                              pay.status === 'Dibayarkan' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {pay.status === 'Dibayarkan' ? `Dibayarkan · ${pay.paidAt}` : 'Draft'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Fixed Bottom Navigation Bar (5 Tabs: Beranda, Presensi, Cuti, Laporan, Profil) */}
      <nav
        aria-label="Navigasi Mobile Karyawan"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-5 h-16 items-center">
          {BOTTOM_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isActive ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Selfie Capture Bottom Sheet Modal */}
      {selfieModalMode && (
        <SelfieCaptureModal
          mode={selfieModalMode}
          employeeName={essEmployee.fullName}
          onConfirm={handleSelfieConfirm}
          onClose={() => setSelfieModalMode(null)}
        />
      )}

      {/* Notification Inbox Drawer */}
      {notifDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden max-h-[80vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Notifikasi Karyawan
              </h3>
              <button
                type="button"
                onClick={() => setNotifDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 overflow-y-auto">
              {myNotifications.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  Belum ada notifikasi. Persetujuan cuti atau pembayaran gaji akan muncul otomatis di sini.
                </div>
              ) : (
                myNotifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => void markNotificationRead(n.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      n.isRead ? 'bg-white' : 'bg-indigo-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">{n.title}</p>
                      {!n.isRead && (
                        <span className="text-[10px] font-bold text-indigo-600">Baru</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{n.message}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
