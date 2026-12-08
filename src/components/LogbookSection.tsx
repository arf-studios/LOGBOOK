import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Phone,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AGENCY_CONTACT,
  type JournalistDossier,
  type LogbookEntry,
  type LogbookStatus,
} from '../data/dossiers';
import {
  filterLogbookEntries,
  formatLogbookCsv,
  sortLogbookEntries,
  validateLogbookInput,
  type LogbookDraftInput,
} from '../lib/pressbook';

interface LogbookSectionProps {
  dossiers: JournalistDossier[];
  selectedDossierId: string;
  entries: LogbookEntry[];
  onCreateEntry: (draft: LogbookDraftInput) => void;
  onCycleStatus: (id: string) => void;
  onDeleteEntry: (id: string) => void;
  onOpenAgency: () => void;
  onCopyAgency: () => void;
  onNotify: (message: string) => void;
}

const STATUS_TABS: Array<{ value: 'ALL' | LogbookStatus; label: string }> = [
  { value: 'ALL', label: 'Semua' },
  { value: 'Terjadwal', label: 'Terjadwal' },
  { value: 'Ditindaklanjuti', label: 'Ditindaklanjuti' },
  { value: 'Selesai', label: 'Selesai' },
];

export function LogbookSection({
  dossiers,
  selectedDossierId,
  entries,
  onCreateEntry,
  onCycleStatus,
  onDeleteEntry,
  onOpenAgency,
  onCopyAgency,
  onNotify,
}: LogbookSectionProps) {
  const defaultDate = '2026-12-16';
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState('');
  const [dossierId, setDossierId] = useState(selectedDossierId);
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState('10:00');
  const [status, setStatus] = useState<LogbookStatus>('Terjadwal');
  const [brief, setBrief] = useState('');
  const [errors, setErrors] = useState<
    Partial<Record<keyof LogbookDraftInput, string>>
  >({});

  const [statusFilter, setStatusFilter] = useState<'ALL' | LogbookStatus>('ALL');
  const [ledgerQuery, setLedgerQuery] = useState('');

  useEffect(() => {
    setDossierId(selectedDossierId);
  }, [selectedDossierId]);

  // Sync dropdown when user explicitly clicks "Jadwalkan PressCon" from another dossier
  const effectiveDossierId = dossiers.some((d) => d.id === dossierId)
    ? dossierId
    : selectedDossierId;

  const visibleEntries = sortLogbookEntries(
    filterLogbookEntries(entries, {
      status: statusFilter,
      query: ledgerQuery,
    }),
  );

  const scheduledCount = entries.filter((e) => e.status === 'Terjadwal').length;
  const completedCount = entries.filter((e) => e.status === 'Selesai').length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const draft: LogbookDraftInput = {
      title,
      org,
      dossierId: effectiveDossierId,
      location,
      date,
      time,
      status,
      brief,
    };

    const result = validateLogbookInput(draft);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    onCreateEntry(draft);
    setTitle('');
    setLocation('');
    setBrief('');
  };

  const handleExportCsv = () => {
    if (entries.length === 0) {
      onNotify('Belum ada catatan logbook untuk diekspor.');
      return;
    }
    const csv = formatLogbookCsv(sortLogbookEntries(entries));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pressbook-logbook-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Logbook PressCon berhasil diekspor ke CSV.');
  };

  return (
    <section
      id="logbook"
      aria-labelledby="logbook-heading"
      className="scroll-mt-16 border-t border-[#E8D5B7]/14 bg-obsidian-dots py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
        {/* Section Heading & Summary Counts */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E8D5B7]/14">
          <div className="max-w-xl">
            <p className="font-mono-ui text-xs tracking-widest uppercase text-[#A78B71]">
              02. Manajemen Logbook &amp; Penjadwalan PressCon
            </p>
            <h2
              id="logbook-heading"
              className="font-display text-3xl sm:text-4xl text-[#F4F0E8] mt-2 leading-tight [text-wrap:balance]"
            >
              Buku Besar <span className="italic text-[#C9B8A0]">Logbook PressCon</span>
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-ui text-xs text-[#C9B8A0]"
            data-testid="logbook-summary-counts"
          >
            <span>Total {entries.length} Catatan</span>
            <span aria-hidden="true" className="text-[#6F665B]">·</span>
            <span>{scheduledCount} Terjadwal</span>
            <span aria-hidden="true" className="text-[#6F665B]">·</span>
            <span>{completedCount} Selesai</span>
          </div>
        </div>

        {/* Main 5 / 7 Workspace Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-10 items-start">
          {/* Left 5 Columns: Validated Logbook Entry Form */}
          <div className="lg:col-span-5">
            <h3 className="font-mono-ui text-xs uppercase tracking-widest text-[#C9B8A0] mb-5">
              Tambah Catatan Logbook Baru
            </h3>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label
                  htmlFor="log-title"
                  className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                >
                  Judul Acara / Agenda PressCon
                </label>
                <input
                  id="log-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
                  }}
                  placeholder="Misal: Peluncuran Lab AI & Riset Kampus"
                  className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm text-[#F4F0E8] placeholder:text-[#6E675E] focus:outline-none"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-[#E8A598]" role="alert">
                    {errors.title}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="log-org"
                  className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                >
                  Instansi / Kampus / Konsultan PR
                </label>
                <input
                  id="log-org"
                  type="text"
                  value={org}
                  onChange={(e) => {
                    setOrg(e.target.value);
                    if (errors.org) setErrors((p) => ({ ...p, org: undefined }));
                  }}
                  placeholder="Misal: Humas Universitas Nusantara"
                  className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm text-[#F4F0E8] placeholder:text-[#6E675E] focus:outline-none"
                />
                {errors.org && (
                  <p className="mt-1 text-xs text-[#E8A598]" role="alert">
                    {errors.org}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="log-dossier"
                  className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                >
                  Jurnalis &amp; Production House Sasaran
                </label>
                <select
                  id="log-dossier"
                  value={effectiveDossierId}
                  onChange={(e) => setDossierId(e.target.value)}
                  className="w-full bg-[#0A0A0A] border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm text-[#F4F0E8] focus:outline-none cursor-pointer"
                >
                  {dossiers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.ph} ({d.desk})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="log-date"
                    className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                  >
                    Tanggal
                  </label>
                  <input
                    id="log-date"
                    type="date"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
                    }}
                    className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm font-mono-ui text-[#F4F0E8] focus:outline-none"
                  />
                  {errors.date && (
                    <p className="mt-1 text-xs text-[#E8A598]" role="alert">
                      {errors.date}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="log-time"
                    className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                  >
                    Jam (WIB)
                  </label>
                  <input
                    id="log-time"
                    type="time"
                    value={time}
                    onChange={(e) => {
                      setTime(e.target.value);
                      if (errors.time) setErrors((p) => ({ ...p, time: undefined }));
                    }}
                    className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm font-mono-ui text-[#F4F0E8] focus:outline-none"
                  />
                  {errors.time && (
                    <p className="mt-1 text-xs text-[#E8A598]" role="alert">
                      {errors.time}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="log-location"
                    className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                  >
                    Lokasi / Tautan Hybrid
                  </label>
                  <input
                    id="log-location"
                    type="text"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      if (errors.location)
                        setErrors((p) => ({ ...p, location: undefined }));
                    }}
                    placeholder="Aula Utama / Zoom"
                    className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm text-[#F4F0E8] placeholder:text-[#6E675E] focus:outline-none"
                  />
                  {errors.location && (
                    <p className="mt-1 text-xs text-[#E8A598]" role="alert">
                      {errors.location}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="log-status"
                    className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                  >
                    Status Awal
                  </label>
                  <select
                    id="log-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LogbookStatus)}
                    className="w-full bg-[#0A0A0A] border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm text-[#F4F0E8] focus:outline-none cursor-pointer"
                  >
                    <option value="Terjadwal">Terjadwal</option>
                    <option value="Ditindaklanjuti">Ditindaklanjuti</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="log-brief"
                  className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
                >
                  Brief &amp; Kebutuhan Liputan
                </label>
                <textarea
                  id="log-brief"
                  rows={3}
                  value={brief}
                  onChange={(e) => {
                    setBrief(e.target.value);
                    if (errors.brief) setErrors((p) => ({ ...p, brief: undefined }));
                  }}
                  placeholder="Ringkasan rilis, daftar narasumber utama, dan kebutuhan wawancara..."
                  className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2 text-sm text-[#F4F0E8] placeholder:text-[#6E675E] focus:outline-none resize-y"
                />
                {errors.brief && (
                  <p className="mt-1 text-xs text-[#E8A598]" role="alert">
                    {errors.brief}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono-ui text-[11px] text-[#8E8579]">
                  Tersimpan otomatis di penyimpanan lokal browser
                </span>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Simpan Catatan Logbook
                </button>
              </div>
            </form>

            {/* Agency Liaison Reference Below Form */}
            <div className="mt-10 pt-8 border-t border-[#E8D5B7]/14">
              <p className="font-mono-ui text-xs uppercase tracking-widest text-[#A78B71]">
                Meja Agensi Penyalur
              </p>
              <p className="text-sm text-[#C9C2B8] mt-2 leading-relaxed">
                Koordinasi undangan pers diverifikasi melalui meja agensi PressBook untuk kesesuaian desk dan jadwal redaksi.
              </p>
              <dl className="mt-4 divide-y divide-[#E8D5B7]/10 border-t border-[#E8D5B7]/10 text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                    PIC Penyalur
                  </dt>
                  <dd className="text-[#F4F0E8]">{AGENCY_CONTACT.pic}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                    WhatsApp
                  </dt>
                  <dd className="font-mono-ui text-[#F4F0E8]">{AGENCY_CONTACT.whatsapp}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                    Email
                  </dt>
                  <dd className="font-mono-ui text-[#F4F0E8]">{AGENCY_CONTACT.email}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onOpenAgency}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E8D5B7]/30 font-mono-ui text-xs uppercase tracking-wider text-[#F4F0E8] hover:border-[#E8D5B7] cursor-pointer whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-[#C9B8A0]" aria-hidden="true" />
                  <span>Detail Agensi</span>
                </button>
                <button
                  type="button"
                  onClick={onCopyAgency}
                  className="inline-flex items-center gap-1.5 px-3 py-2 font-mono-ui text-xs uppercase tracking-wider text-[#C9B8A0] hover:text-[#F4F0E8] cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin Kontak</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right 7 Columns: Structured Logbook Ledger */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8D5B7]/14">
              {/* Interactive Status Filter Segmented Controls */}
              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Filter status logbook"
              >
                {STATUS_TABS.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setStatusFilter(tab.value)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 font-mono-ui text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#E8D5B7] text-[#0A0A0A] font-medium'
                          : 'text-[#ABA396] hover:text-[#F4F0E8] border border-transparent hover:border-[#E8D5B7]/20'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 font-mono-ui text-xs uppercase tracking-wider px-3 py-1.5 border border-[#E8D5B7]/25 text-[#C9B8A0] hover:border-[#E8D5B7] hover:text-[#F4F0E8] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ekspor CSV</span>
              </button>
            </div>

            {/* Ledger Search Input */}
            <div className="py-3 border-b border-[#E8D5B7]/10 relative">
              <Search
                className="w-4 h-4 text-[#A78B71] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="ledger-search" className="sr-only">
                Cari catatan logbook
              </label>
              <input
                id="ledger-search"
                type="text"
                value={ledgerQuery}
                onChange={(e) => setLedgerQuery(e.target.value)}
                placeholder="Cari kode LOG, judul acara, instansi, atau jurnalis..."
                className="w-full bg-transparent pl-6 pr-2 py-1.5 text-sm text-[#F4F0E8] placeholder:text-[#6E675E] focus:outline-none"
              />
            </div>

            {/* Chronological Ledger Entries */}
            <div
              className="divide-y divide-[#E8D5B7]/12"
              data-testid="logbook-ledger"
            >
              {visibleEntries.length === 0 ? (
                <div className="py-12 text-center sm:text-left">
                  <p className="font-mono-ui text-xs uppercase tracking-widest text-[#C9B8A0]">
                    Belum Ada Catatan yang Cocok
                  </p>
                  <p className="text-sm text-[#ABA396] mt-2">
                    Ubah filter status atau gunakan formulir di sebelah kiri untuk menambahkan jadwal PressCon baru.
                  </p>
                </div>
              ) : (
                visibleEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className="py-5 flex flex-col gap-3"
                    data-testid="logbook-entry-row"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-ui text-xs">
                        <span className="text-[#E8D5B7] font-medium">{entry.id}</span>
                        <span aria-hidden="true" className="text-[#6F665B]">·</span>
                        <span className="text-[#C9B8A0]">
                          {entry.date} · {entry.time} WIB
                        </span>
                        <span aria-hidden="true" className="text-[#6F665B]">·</span>
                        <span
                          className={
                            entry.status === 'Selesai'
                              ? 'text-[#B5D2A9]'
                              : entry.status === 'Ditindaklanjuti'
                                ? 'text-[#E8D5B7]'
                                : 'text-[#D6B991]'
                          }
                        >
                          {entry.status === 'Selesai' ? (
                            <CheckCircle2
                              className="inline w-3.5 h-3.5 mr-1 -mt-0.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Clock
                              className="inline w-3.5 h-3.5 mr-1 -mt-0.5"
                              aria-hidden="true"
                            />
                          )}
                          {entry.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onCycleStatus(entry.id)}
                          aria-label={`Ubah status '${entry.title}'`}
                          className="inline-flex items-center gap-1 font-mono-ui text-[11px] uppercase tracking-wider px-2.5 py-1.5 border border-[#E8D5B7]/25 text-[#C9B8A0] hover:border-[#E8D5B7] hover:text-[#F4F0E8] cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCw className="w-3 h-3" aria-hidden="true" />
                          <span>Ubah Status</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Hapus catatan '${entry.title}'`}
                          className="inline-flex items-center justify-center p-1.5 text-[#8E8579] hover:text-[#E8A598] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-display text-2xl text-[#F4F0E8] leading-snug">
                        {entry.title}
                      </h4>
                      <p className="font-mono-ui text-xs text-[#ABA396] mt-1">
                        {entry.org} · {entry.location} · Sasaran: {entry.target}
                      </p>
                      <p className="text-sm text-[#D1C9BE] mt-2 leading-relaxed">
                        {entry.brief}
                      </p>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
