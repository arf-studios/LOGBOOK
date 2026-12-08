import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarPlus, Phone, X } from 'lucide-react';
import { AGENCY_CONTACT, type JournalistDossier, type LogbookEntry } from '../data/dossiers';

interface ReaderSpreadModalProps {
  open: boolean;
  dossier: JournalistDossier;
  relatedLogs: LogbookEntry[];
  pageIndex: number; // 0 = Pages 01–02, 1 = Pages 03–04
  onTurnPage: (delta: number) => void;
  onClose: () => void;
  onOpenAgency: () => void;
  onSchedulePresscon: () => void;
}

export function ReaderSpreadModal({
  open,
  dossier,
  relatedLogs,
  pageIndex,
  onTurnPage,
  onClose,
  onOpenAgency,
  onSchedulePresscon,
}: ReaderSpreadModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onTurnPage(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onTurnPage(-1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, onTurnPage]);

  if (!open) return null;

  const extraCoverage = dossier.coverage.slice(2);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-black/75 p-4 sm:p-6 lg:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-spread-title"
      data-testid="reader-spread-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Reader Utility Bar */}
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between gap-4 border border-[#C9B8A0]/25 bg-[#121110] px-4 py-2.5 text-[#F4F0E8]">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 font-mono-ui text-xs tracking-wider uppercase text-[#C9B8A0] hover:text-[#F4F0E8] min-h-[40px] px-2 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali ke Panggung</span>
        </button>

        <div className="hidden sm:flex items-center gap-2 font-mono-ui text-xs tracking-wider uppercase text-[#ABA396]">
          <BookOpen className="w-3.5 h-3.5 text-[#C9B8A0]" aria-hidden="true" />
          <span id="reader-spread-title">
            Dossier {dossier.code} · {dossier.name}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup buku dossier"
          className="inline-flex items-center gap-1.5 font-mono-ui text-xs tracking-wider uppercase text-[#F4F0E8] hover:text-[#E8D5B7] min-h-[40px] px-2.5 cursor-pointer whitespace-nowrap"
        >
          <span>Tutup</span>
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Physical Two-Page Archival Book Spread */}
      <div className="mx-auto my-auto w-full max-w-5xl max-h-[70svh] overflow-y-auto md:overflow-hidden rounded-[2px] border border-[#C9B8A0]/40 bg-archival-paper text-[#1D1A16] shadow-[0_30px_80px_rgba(0,0,0,0.65)] grid grid-cols-1 md:grid-cols-2">
        {/* Left Page */}
        <article className="relative p-6 sm:p-8 lg:p-10 md:max-h-[70svh] md:overflow-y-auto flex flex-col justify-between gap-6 border-b md:border-b-0 md:border-r border-[#1D1A16]/15 bg-gradient-to-l from-[#1D1A16]/[0.05] via-transparent to-transparent">
          {pageIndex === 0 ? (
            <>
              <div>
                <p className="font-mono-ui text-[11px] tracking-widest uppercase text-[#6A6053]">
                  Halaman 01 · Identitas Jurnalis
                </p>
                <div className="h-px bg-[#1D1A16]/15 my-3" />
                <h2 className="font-display italic text-3xl sm:text-4xl text-[#1D1A16] leading-tight">
                  {dossier.name}
                </h2>
                <p className="font-mono-ui text-xs tracking-wider uppercase text-[#7A6146] mt-2">
                  {dossier.ph} · {dossier.desk} · {dossier.city}
                </p>
                <p className="mt-5 text-[15px] leading-relaxed text-[#2C2721]">
                  {dossier.summary}
                </p>

                <dl className="mt-6 border-t border-[#1D1A16]/15 divide-y divide-[#1D1A16]/12 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#6A6053]">
                      Jabatan
                    </dt>
                    <dd className="font-medium text-right">{dossier.role}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#6A6053]">
                      Pengalaman
                    </dt>
                    <dd className="font-mono-ui text-right">{dossier.experience}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#6A6053]">
                      Kode Arsip
                    </dt>
                    <dd className="font-mono-ui text-right">{dossier.code}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between border-t border-[#1D1A16]/15 pt-3 font-mono-ui text-[11px] text-[#6A6053]">
                <span>01</span>
                <span>{dossier.ph}</span>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="font-mono-ui text-[11px] tracking-widest uppercase text-[#6A6053]">
                  Halaman 03 · Arsip Tambahan &amp; Logbook Terkait
                </p>
                <div className="h-px bg-[#1D1A16]/15 my-3" />

                {extraCoverage.length > 0 ? (
                  <div className="space-y-4">
                    {extraCoverage.map((item) => (
                      <div
                        key={item.id}
                        className="pb-4 border-b border-[#1D1A16]/12 last:border-b-0"
                      >
                        <p className="font-mono-ui text-[11px] uppercase tracking-wider text-[#7A6146]">
                          {item.date} · {item.format}
                        </p>
                        <h3 className="font-display text-xl text-[#1D1A16] mt-1 leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-[#4F483F] mt-1.5 leading-relaxed">
                          {item.note}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-[#4F483F]">
                    Seluruh riwayat liputan utama telah ditampilkan pada halaman 02. Anda dapat menambah catatan liputan baru langsung melalui panel detail katalog.
                  </p>
                )}

                <div className="mt-6 pt-5 border-t border-[#1D1A16]/15">
                  <p className="font-mono-ui text-[11px] tracking-widest uppercase text-[#6A6053] mb-3">
                    Logbook PressCon Terhubung ({relatedLogs.length})
                  </p>
                  {relatedLogs.length === 0 ? (
                    <p className="text-sm text-[#5E584E]">
                      Belum ada jadwal PressCon yang tercatat untuk {dossier.name}.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {relatedLogs.slice(0, 3).map((log) => (
                        <li
                          key={log.id}
                          className="border-b border-dotted border-[#1D1A16]/20 pb-2.5 last:border-b-0"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono-ui text-[11px] text-[#7A6146]">
                            <span>{log.id} · {log.date} {log.time} WIB</span>
                            <span>{log.status}</span>
                          </div>
                          <p className="font-medium text-sm text-[#1D1A16] mt-0.5">
                            {log.title}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#1D1A16]/15 pt-3 font-mono-ui text-[11px] text-[#6A6053]">
                <span>03</span>
                <span>Arsip Logbook</span>
              </div>
            </>
          )}
        </article>

        {/* Right Page */}
        <article className="relative p-6 sm:p-8 lg:p-10 md:max-h-[70svh] md:overflow-y-auto flex flex-col justify-between gap-6 bg-gradient-to-r from-[#1D1A16]/[0.04] via-transparent to-transparent">
          {pageIndex === 0 ? (
            <>
              <div>
                <p className="font-mono-ui text-[11px] tracking-widest uppercase text-[#6A6053]">
                  Halaman 02 · Riwayat Liputan Utama
                </p>
                <div className="h-px bg-[#1D1A16]/15 my-3" />

                <div className="divide-y divide-[#1D1A16]/15">
                  {dossier.coverage.slice(0, 2).map((entry, idx) => (
                    <div key={entry.id} className="py-4 first:pt-1">
                      <p className="font-mono-ui text-[11px] uppercase tracking-wider text-[#7A6146]">
                        0{idx + 1} · {entry.date} · {entry.format}
                      </p>
                      <h3 className="font-display text-2xl text-[#1D1A16] mt-1.5 leading-snug">
                        {entry.title}
                      </h3>
                      <p className="text-sm text-[#4F483F] mt-2 leading-relaxed">
                        {entry.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#1D1A16]/15 pt-3 font-mono-ui text-[11px] text-[#6A6053]">
                <span>{dossier.coverage.length} Catatan Liputan</span>
                <span>02</span>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="font-mono-ui text-[11px] tracking-widest uppercase text-[#6A6053]">
                  Halaman 04 · Penyaluran Agensi &amp; Tindak Lanjut
                </p>
                <div className="h-px bg-[#1D1A16]/15 my-3" />

                <h3 className="font-display italic text-3xl text-[#1D1A16] leading-tight">
                  Koordinasi Undangan Pers
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#2C2721]">
                  Untuk mengundang <strong>{dossier.name}</strong> ({dossier.ph}) dalam konferensi pers, wawancara eksklusif, atau kunjungan media kampus, teruskan brief melalui meja agensi PressBook atau catat langsung di Logbook PressCon.
                </p>

                <dl className="mt-6 border-t border-[#1D1A16]/15 divide-y divide-[#1D1A16]/12 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#6A6053]">
                      PIC Penyalur
                    </dt>
                    <dd className="font-medium text-right">{AGENCY_CONTACT.pic}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#6A6053]">
                      WhatsApp Desk
                    </dt>
                    <dd className="font-mono-ui text-right">{AGENCY_CONTACT.whatsapp}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#6A6053]">
                      Email Redaksi
                    </dt>
                    <dd className="font-mono-ui text-right">{AGENCY_CONTACT.email}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between border-t border-[#1D1A16]/15 pt-3 font-mono-ui text-[11px] text-[#6A6053]">
                <span>PressBook Agency Desk</span>
                <span>04</span>
              </div>
            </>
          )}
        </article>
      </div>

      {/* Bottom Reader Navigation & Actions */}
      <div className="mx-auto w-full max-w-5xl flex flex-wrap items-center justify-between gap-3 border border-[#C9B8A0]/25 bg-[#121110] px-4 py-2.5 text-[#F4F0E8]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pageIndex === 0}
            onClick={() => onTurnPage(-1)}
            aria-label="Halaman sebelumnya"
            className="inline-flex items-center gap-1.5 font-mono-ui text-xs uppercase tracking-wider px-3 min-h-[40px] border border-[#C9B8A0]/25 text-[#F4F0E8] hover:border-[#E8D5B7] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>

          <span
            className="font-mono-ui text-xs tracking-widest px-3 text-[#C9B8A0]"
            data-testid="reader-page-indicator"
          >
            {pageIndex === 0 ? '01–02 / 04' : '03–04 / 04'}
          </span>

          <button
            type="button"
            disabled={pageIndex === 1}
            onClick={() => onTurnPage(1)}
            aria-label="Halaman berikutnya"
            className="inline-flex items-center gap-1.5 font-mono-ui text-xs uppercase tracking-wider px-3 min-h-[40px] border border-[#C9B8A0]/25 text-[#F4F0E8] hover:border-[#E8D5B7] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <span>Berikutnya</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAgency();
            }}
            className="inline-flex items-center gap-2 font-mono-ui text-xs uppercase tracking-wider px-4 min-h-[40px] border border-[#C9B8A0]/35 text-[#F4F0E8] hover:border-[#E8D5B7] cursor-pointer whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 text-[#C9B8A0]" aria-hidden="true" />
            <span>Hubungi Agensi</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSchedulePresscon();
            }}
            className="inline-flex items-center gap-2 font-mono-ui text-xs uppercase tracking-wider px-4 min-h-[40px] bg-[#E8D5B7] text-[#0A0A0A] font-medium hover:bg-[#F4E7CE] cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Catat di Logbook</span>
          </button>
        </div>
      </div>
    </div>
  );
}
