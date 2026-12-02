import React, { useEffect, useState } from 'react';
import { CalendarDays, Check, Clock, Save } from 'lucide-react';
import { useHRM } from '../../context/HRMContext';
import { WorkDayName } from '../../types/hrm';

const ALL_DAYS: WorkDayName[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

export const ScheduleView: React.FC = () => {
  const { workSchedule, updateWorkSchedule } = useHRM();

  const [activeDays, setActiveDays] = useState<WorkDayName[]>([
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
  ]);
  const [clockInTime, setClockInTime] = useState('08:00');
  const [clockOutTime, setClockOutTime] = useState('17:00');
  const [lateToleranceMinutes, setLateToleranceMinutes] = useState(15);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (workSchedule) {
      setActiveDays(workSchedule.activeDays);
      setClockInTime(workSchedule.clockInTime);
      setClockOutTime(workSchedule.clockOutTime);
      setLateToleranceMinutes(workSchedule.lateToleranceMinutes);
    }
  }, [workSchedule]);

  const toggleDay = (day: WorkDayName) => {
    setActiveDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev; // Keep at least 1 active day
        return prev.filter((d) => d !== day);
      }
      return ALL_DAYS.filter((d) => prev.includes(d) || d === day);
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await updateWorkSchedule({
        activeDays,
        clockInTime,
        clockOutTime,
        lateToleranceMinutes: Number(lateToleranceMinutes) || 0,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3 pb-5 border-b border-slate-200">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Pengaturan Hari dan Jam Kerja Operasional
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Jadwal ini otomatis menentukan batas status Hadir/Terlambat saat karyawan melakukan Clock-In di Mobile PWA.
            </p>
          </div>
        </div>

        {/* Active Days Picker */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-3">
            Hari Kerja Aktif ({activeDays.length} hari/minggu)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {ALL_DAYS.map((day) => {
              const selected = activeDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>{day}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Shift Hours */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Jam Masuk Standar
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="time"
                required
                value={clockInTime}
                onChange={(e) => setClockInTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-3 text-sm font-mono tabular-nums focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Jam Pulang Standar
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="time"
                required
                value={clockOutTime}
                onChange={(e) => setClockOutTime(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-3 text-sm font-mono tabular-nums focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Toleransi Terlambat (Menit)
            </label>
            <input
              type="number"
              min={0}
              max={180}
              required
              value={lateToleranceMinutes}
              onChange={(e) => setLateToleranceMinutes(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono tabular-nums focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {savedNotice ? (
              <span className="text-emerald-700 font-semibold">
                Pengaturan hari dan jam kerja berhasil disinkronkan ke Firestore.
              </span>
            ) : (
              <span>Perubahan langsung berlaku untuk seluruh perangkat Mobile ESS.</span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan Jadwal'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
