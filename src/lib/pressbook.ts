import type {
  JournalistDossier,
  LogbookEntry,
  LogbookStatus,
} from '../data/dossiers';

export interface DossierFilterCriteria {
  search: string;
  ph: string;
  desk: string;
}

export interface LogbookFilterCriteria {
  status: 'ALL' | LogbookStatus;
  query: string;
}

export interface LogbookDraftInput {
  title: string;
  org: string;
  dossierId: string;
  location: string;
  date: string;
  time: string;
  status: LogbookStatus;
  brief: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof LogbookDraftInput, string>>;
}

export function filterDossiers(
  dossiers: JournalistDossier[],
  criteria: DossierFilterCriteria,
): JournalistDossier[] {
  const q = criteria.search.trim().toLowerCase();
  return dossiers.filter((d) => {
    const okPh = criteria.ph === 'ALL' || d.ph === criteria.ph;
    const okDesk = criteria.desk === 'ALL' || d.desk === criteria.desk;
    const okSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.ph.toLowerCase().includes(q) ||
      d.desk.toLowerCase().includes(q) ||
      d.city.toLowerCase().includes(q) ||
      d.role.toLowerCase().includes(q) ||
      d.summary.toLowerCase().includes(q) ||
      d.coverage.some(
        (c) =>
          c.title.toLowerCase().includes(q) || c.format.toLowerCase().includes(q),
      );
    return okPh && okDesk && okSearch;
  });
}

export function stepDossierSelection(
  filtered: JournalistDossier[],
  currentId: string,
  delta: number,
): string | null {
  if (filtered.length === 0) return null;
  const currentIndex = filtered.findIndex((d) => d.id === currentId);
  const baseIndex = currentIndex === -1 ? 0 : currentIndex;
  const nextIndex = (baseIndex + delta + filtered.length) % filtered.length;
  return filtered[nextIndex].id;
}

export function validateLogbookInput(input: LogbookDraftInput): ValidationResult {
  const errors: Partial<Record<keyof LogbookDraftInput, string>> = {};

  if (!input.title.trim() || input.title.trim().length < 4) {
    errors.title = 'Judul acara atau catatan logbook minimal 4 karakter.';
  }
  if (!input.org.trim()) {
    errors.org = 'Nama instansi, kampus, atau konsultan PR wajib diisi.';
  }
  if (!input.dossierId.trim()) {
    errors.dossierId = 'Pilih jurnalis & Production House sasaran.';
  }
  if (!input.location.trim()) {
    errors.location = 'Lokasi fisik atau tautan pertemuan wajib diisi.';
  }
  if (!input.date.trim()) {
    errors.date = 'Tanggal pelaksanaan wajib dipilih.';
  }
  if (!input.time.trim()) {
    errors.time = 'Jam pelaksanaan (WIB) wajib dipilih.';
  }
  if (!input.brief.trim() || input.brief.trim().length < 10) {
    errors.brief = 'Ringkasan brief minimal 10 karakter agar jelas bagi redaksi.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterLogbookEntries(
  entries: LogbookEntry[],
  criteria: LogbookFilterCriteria,
): LogbookEntry[] {
  const q = criteria.query.trim().toLowerCase();
  return entries.filter((entry) => {
    const okStatus = criteria.status === 'ALL' || entry.status === criteria.status;
    const okQuery =
      !q ||
      entry.id.toLowerCase().includes(q) ||
      entry.title.toLowerCase().includes(q) ||
      entry.org.toLowerCase().includes(q) ||
      entry.target.toLowerCase().includes(q) ||
      entry.location.toLowerCase().includes(q) ||
      entry.brief.toLowerCase().includes(q);
    return okStatus && okQuery;
  });
}

export function sortLogbookEntries(entries: LogbookEntry[]): LogbookEntry[] {
  return [...entries].sort((a, b) => {
    const keyA = `${a.date}T${a.time}`;
    const keyB = `${b.date}T${b.time}`;
    return keyB.localeCompare(keyA);
  });
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

export function formatLogbookCsv(entries: LogbookEntry[]): string {
  const header = [
    'Kode',
    'Judul Acara',
    'Instansi',
    'Jurnalis & PH',
    'Tanggal',
    'Jam (WIB)',
    'Lokasi',
    'Status',
    'Brief',
  ];
  const rows = entries.map((e) =>
    [
      e.id,
      e.title,
      e.org,
      e.target,
      e.date,
      e.time,
      e.location,
      e.status,
      e.brief,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

/**
 * DESIGN.md §6.2 — Parametric page curvature along the spine hinge.
 * x: distance from spine edge [0..width], progress: turn progress [0..1].
 */
export function computeBookPageCurl(
  x: number,
  width: number,
  progress: number,
  maxCurl = 0.085,
): number {
  if (width <= 0) return 0;
  if (x <= 0 || x >= width || progress <= 0 || progress >= 1) return 0;
  return (
    maxCurl *
    Math.sin(Math.PI * (x / width)) *
    Math.sin(Math.PI * progress)
  );
}

export function nextLogbookStatus(current: LogbookStatus): LogbookStatus {
  const order: LogbookStatus[] = ['Terjadwal', 'Ditindaklanjuti', 'Selesai'];
  return order[(order.indexOf(current) + 1) % order.length];
}
