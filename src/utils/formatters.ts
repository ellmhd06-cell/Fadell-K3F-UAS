const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] as const;

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDisplayDate(input: Date | string): string {
  let d: Date;
  if (input instanceof Date) {
    d = input;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, day] = input.split('-').map(Number);
    d = new Date(y, m - 1, day);
  } else if (/^\d{2}-[A-Za-z]{3}-\d{4}$/.test(input)) {
    return input;
  } else {
    d = new Date(input);
  }
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${pad2(now.getDate())}-${MONTHS_ID[now.getMonth()]}-${now.getFullYear()}`;
  }
  return `${pad2(d.getDate())}-${MONTHS_ID[d.getMonth()]}-${d.getFullYear()}`;
}

export function parseDisplayDate(displayDate: string): Date {
  const match = displayDate.match(/^(\d{2})-([A-Za-z]{3})-(\d{4})$/);
  if (!match) return new Date();
  const day = Number(match[1]);
  const monthIdx = MONTH_MAP[match[2].toLowerCase()] ?? 0;
  const year = Number(match[3]);
  return new Date(year, monthIdx, day);
}

export function toDateKey(input: Date | string): string {
  const d = typeof input === 'string'
    ? (/^\d{4}-\d{2}-\d{2}$/.test(input) ? new Date(`${input}T00:00:00`) : parseDisplayDate(input))
    : input;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatTimeHHMM(d: Date = new Date()): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function calcWorkMinutes(clockIn: string, clockOut: string): number {
  if (!clockIn || !clockOut) return 0;
  const [inH, inM] = clockIn.split(':').map(Number);
  const [outH, outM] = clockOut.split(':').map(Number);
  if ([inH, inM, outH, outM].some((v) => Number.isNaN(v))) return 0;
  const diff = outH * 60 + outM - (inH * 60 + inM);
  return Math.max(0, Math.min(1440, diff));
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '0j 0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}j ${m}m`;
}

export function countDaysInclusive(startInput: string, endInput: string): number {
  const start = /^\d{4}-\d{2}-\d{2}$/.test(startInput)
    ? new Date(`${startInput}T00:00:00`)
    : parseDisplayDate(startInput);
  const end = /^\d{4}-\d{2}-\d{2}$/.test(endInput)
    ? new Date(`${endInput}T00:00:00`)
    : parseDisplayDate(endInput);
  const diffMs = end.getTime() - start.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, days);
}

export function isLateClockIn(clockInHHMM: string, scheduleStartHHMM: string, toleranceMinutes: number): boolean {
  const [cH, cM] = clockInHHMM.split(':').map(Number);
  const [sH, sM] = scheduleStartHHMM.split(':').map(Number);
  return cH * 60 + cM > sH * 60 + sM + toleranceMinutes;
}

export function getMonthDateRange(baseDate: Date = new Date()): { startKey: string; endKey: string; startDisplay: string; endDisplay: string } {
  const first = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
  const last = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
  return {
    startKey: toDateKey(first),
    endKey: toDateKey(last),
    startDisplay: formatDisplayDate(first),
    endDisplay: formatDisplayDate(last),
  };
}

export function getIndonesianDayName(d: Date = new Date()): string {
  const names = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return names[d.getDay()];
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
