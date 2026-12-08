import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarPlus,
  Check,
  Library,
  Sun,
} from 'lucide-react';
import {
  AGENCY_CONTACT,
  INITIAL_DOSSIERS,
  INITIAL_LOGBOOK_ENTRIES,
  type JournalistDossier,
  type LightPreset,
  type LogbookEntry,
  type StageViewMode,
} from './data/dossiers';
import {
  filterDossiers,
  nextLogbookStatus,
  stepDossierSelection,
  type LogbookDraftInput,
} from './lib/pressbook';
import { BookStage3D } from './components/BookStage3D';
import { ReaderSpreadModal } from './components/ReaderSpreadModal';
import { CatalogSection } from './components/CatalogSection';
import { LogbookSection } from './components/LogbookSection';
import { InfoModal, type ModalState } from './components/InfoModal';

const STORAGE_DOSSIERS = 'pressbook_dossiers_v3';
const STORAGE_LOGBOOK = 'pressbook_logbook_v3';
const STORAGE_LIGHT = 'pressbook_light_v3';

const LIGHT_LABELS: Record<LightPreset, string> = {
  daylight: 'Siang',
  warm: 'Hangat',
  dusk: 'Senja',
};

function loadSavedDossiers(): JournalistDossier[] {
  try {
    const raw = localStorage.getItem(STORAGE_DOSSIERS);
    if (!raw) return INITIAL_DOSSIERS;
    const parsed = JSON.parse(raw) as JournalistDossier[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_DOSSIERS;
  } catch {
    return INITIAL_DOSSIERS;
  }
}

function loadSavedLogbook(): LogbookEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_LOGBOOK);
    if (!raw) return INITIAL_LOGBOOK_ENTRIES;
    const parsed = JSON.parse(raw) as LogbookEntry[];
    return Array.isArray(parsed) ? parsed : INITIAL_LOGBOOK_ENTRIES;
  } catch {
    return INITIAL_LOGBOOK_ENTRIES;
  }
}

function loadSavedLight(): LightPreset {
  try {
    const raw = localStorage.getItem(STORAGE_LIGHT);
    if (raw === 'daylight' || raw === 'warm' || raw === 'dusk') return raw;
  } catch {
    // ignore storage errors
  }
  return 'warm';
}

export default function App() {
  const [dossiers, setDossiers] = useState<JournalistDossier[]>(loadSavedDossiers);
  const [logbookEntries, setLogbookEntries] =
    useState<LogbookEntry[]>(loadSavedLogbook);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DOSSIERS[0].id);
  const [viewMode, setViewMode] = useState<StageViewMode>('featured');
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [pageTurnNonce, setPageTurnNonce] = useState<number>(0);
  const [lightPreset, setLightPreset] = useState<LightPreset>(loadSavedLight);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  // Filter states shared between Shelf 3D view, Title Rail, and Catalog
  const [search, setSearch] = useState('');
  const [phFilter, setPhFilter] = useState('ALL');
  const [deskFilter, setDeskFilter] = useState('ALL');

  const [modal, setModal] = useState<ModalState>({ type: 'closed' });
  const [toast, setToast] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DOSSIERS, JSON.stringify(dossiers));
    } catch {
      // ignore storage quota errors
    }
  }, [dossiers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOGBOOK, JSON.stringify(logbookEntries));
    } catch {
      // ignore storage quota errors
    }
  }, [logbookEntries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIGHT, lightPreset);
    } catch {
      // ignore storage quota errors
    }
  }, [lightPreset]);

  const notify = useCallback((message: string) => {
    setToast(message);
    setAnnouncement(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const filteredDossiers = useMemo(
    () => filterDossiers(dossiers, { search, ph: phFilter, desk: deskFilter }),
    [dossiers, search, phFilter, deskFilter],
  );

  const filteredIds = useMemo(
    () => filteredDossiers.map((d) => d.id),
    [filteredDossiers],
  );

  // Ensure active selection stays valid when filters narrow results
  useEffect(() => {
    if (
      filteredDossiers.length > 0 &&
      !filteredDossiers.some((d) => d.id === selectedId)
    ) {
      setSelectedId(filteredDossiers[0].id);
    }
  }, [filteredDossiers, selectedId]);

  const selectedDossier = useMemo(
    () => dossiers.find((d) => d.id === selectedId) || dossiers[0],
    [dossiers, selectedId],
  );

  const selectedIndexInFiltered = Math.max(
    0,
    filteredDossiers.findIndex((d) => d.id === selectedDossier.id),
  );

  const relatedLogsForSelected = useMemo(
    () => logbookEntries.filter((e) => e.dossierId === selectedDossier.id),
    [logbookEntries, selectedDossier.id],
  );

  const uniqueDeskCount = useMemo(
    () => new Set(dossiers.map((d) => d.desk)).size,
    [dossiers],
  );

  const handleSelectDossier = useCallback(
    (id: string) => {
      setSelectedId(id);
      setPageIndex(0);
      const found = dossiers.find((d) => d.id === id);
      if (found) {
        setAnnouncement(`Dossier aktif: ${found.name}, ${found.ph}.`);
      }
    },
    [dossiers],
  );

  const handleStepSelection = useCallback(
    (delta: number) => {
      const nextId = stepDossierSelection(filteredDossiers, selectedId, delta);
      if (nextId) handleSelectDossier(nextId);
    },
    [filteredDossiers, selectedId, handleSelectDossier],
  );

  const handleOpenReader = useCallback(() => {
    setPageIndex(0);
    setViewMode('reader');
    setAnnouncement(`Membuka buku dossier ${selectedDossier.name}.`);
  }, [selectedDossier.name]);

  const handleCloseReader = useCallback(() => {
    setViewMode('featured');
  }, []);

  const handleTurnPage = useCallback((delta: number) => {
    setPageIndex((prev) => {
      const next = prev + delta;
      if (next < 0 || next > 1) return prev;
      setPageTurnNonce((n) => n + 1);
      return next;
    });
  }, []);

  const handleToggleShelf = useCallback(() => {
    setViewMode((prev) => (prev === 'shelf' ? 'featured' : 'shelf'));
  }, []);

  const handleSelectFromShelf = useCallback(
    (id: string) => {
      handleSelectDossier(id);
      setViewMode('featured');
    },
    [handleSelectDossier],
  );

  const handleCycleLight = useCallback(() => {
    const order: LightPreset[] = ['daylight', 'warm', 'dusk'];
    setLightPreset((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length];
      notify(`Pencahayaan panggung: ${LIGHT_LABELS[next]}`);
      return next;
    });
  }, [notify]);

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setPhFilter('ALL');
    setDeskFilter('ALL');
    setSelectedId(dossiers[0].id);
  }, [dossiers]);

  const scrollToSection = useCallback(
    (id: string, focusId?: string) => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      if (focusId) {
        window.setTimeout(() => {
          document.getElementById(focusId)?.focus();
        }, 280);
      }
    },
    [reducedMotion],
  );

  const handleCreateLogbookEntry = useCallback(
    (draft: LogbookDraftInput) => {
      const targetDossier =
        dossiers.find((d) => d.id === draft.dossierId) || selectedDossier;
      const newEntry: LogbookEntry = {
        id: `LOG-${Math.floor(2700 + Math.random() * 7200)}`,
        title: draft.title.trim(),
        org: draft.org.trim(),
        dossierId: targetDossier.id,
        target: `${targetDossier.name} (${targetDossier.ph})`,
        location: draft.location.trim(),
        date: draft.date,
        time: draft.time,
        status: draft.status,
        brief: draft.brief.trim(),
        createdAt: new Date().toISOString(),
      };

      setLogbookEntries((prev) => [newEntry, ...prev]);
      setModal({ type: 'confirmation', entry: newEntry });
      notify(`Catatan ${newEntry.id} berhasil disimpan ke Logbook.`);
    },
    [dossiers, selectedDossier, notify],
  );

  const handleCycleLogbookStatus = useCallback(
    (id: string) => {
      setLogbookEntries((prev) =>
        prev.map((entry) => {
          if (entry.id !== id) return entry;
          const updated = nextLogbookStatus(entry.status);
          notify(`Status ${entry.id} diubah menjadi ${updated}.`);
          return { ...entry, status: updated };
        }),
      );
    },
    [notify],
  );

  const handleDeleteLogbookEntry = useCallback(
    (id: string) => {
      setLogbookEntries((prev) => prev.filter((e) => e.id !== id));
      notify(`Catatan ${id} dihapus dari Logbook.`);
    },
    [notify],
  );

  const handleAddCoverage = useCallback(
    (
      dossierId: string,
      payload: { date: string; format: string; title: string; note: string },
    ) => {
      setDossiers((prev) =>
        prev.map((d) => {
          if (d.id !== dossierId) return d;
          return {
            ...d,
            coverage: [
              {
                id: `cov-${Date.now()}`,
                ...payload,
              },
              ...d.coverage,
            ],
          };
        }),
      );
      notify('Catatan liputan baru berhasil ditambahkan ke dossier.');
    },
    [notify],
  );

  const handleCopyAgency = useCallback(() => {
    const text = `PressBook Agency | PIC: ${AGENCY_CONTACT.pic} | WA: ${AGENCY_CONTACT.whatsapp} | Email: ${AGENCY_CONTACT.email}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    notify('Kontak agensi berhasil disalin.');
  }, [notify]);

  return (
    <div
      className={`min-h-screen bg-[#0A0A0A] text-[#F4F0E8] ${reducedMotion ? 'reduced-motion' : ''}`}
    >
      <a
        href="#katalog"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:bg-[#E8D5B7] focus:text-[#0A0A0A] focus:px-4 focus:py-2 font-mono-ui text-xs uppercase"
      >
        Lewati panggung 3D ke katalog dan logbook
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* =====================================================================
          STRICT 3-ZONE TOP NAVIGATION BAR
          ===================================================================== */}
      <header className="sticky top-0 z-30 border-b border-[#E8D5B7]/14 bg-[#0A0A0A]/95">
        <div className="mx-auto max-w-[1360px] h-16 px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#ringkasan"
            className="font-display italic font-semibold text-2xl tracking-tight text-[#F4F0E8] hover:text-[#E8D5B7] transition-colors whitespace-nowrap shrink-0"
          >
            PressBook
          </a>

          {/* Zone 2: 4 Concise Single-Line Nav Links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-xs font-mono-ui uppercase tracking-widest text-[#ABA396]"
          >
            <a
              href="#ringkasan"
              className="hover:text-[#F4F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              Ringkasan
            </a>
            <a
              href="#panggung"
              className="hover:text-[#F4F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              Panggung 3D
            </a>
            <a
              href="#katalog"
              className="hover:text-[#F4F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              Katalog
            </a>
            <a
              href="#logbook"
              className="hover:text-[#F4F0E8] transition-colors whitespace-nowrap shrink-0"
            >
              Logbook
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('logbook', 'log-title')}
              className="px-4 py-2 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Catat Logbook
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* ===================================================================
            SECTION 1: CONCISE INFORMATIVE LANDING + INTERACTIVE 3D BOOK STAGE
            =================================================================== */}
        <section
          id="ringkasan"
          aria-labelledby="hero-heading"
          className="bg-obsidian-dots relative overflow-x-clip"
        >
          <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12 py-10 lg:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-stretch">
              {/* Left 5 Cols: Informative, Concise Landing Brief */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-8 py-2">
                <div>
                  <p className="font-mono-ui text-xs uppercase tracking-[0.2em] text-[#A78B71]">
                    Know The Press · Own Your Connection
                  </p>
                  <h1
                    id="hero-heading"
                    className="font-display text-4xl sm:text-5xl xl:text-[54px] leading-[1.06] tracking-[-0.02em] text-[#F4F0E8] mt-4 [text-wrap:balance]"
                  >
                    Dossier Jurnalis &amp;{' '}
                    <span className="italic text-[#C9B8A0]">
                      Logbook PressCon
                    </span>{' '}
                    dalam Satu Rak.
                  </h1>
                  <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[#BEB6AA] max-w-lg">
                    Kelola profil jurnalis, rekam jejak liputan, dan agenda konferensi pers bagi Humas instansi, kampus, dan konsultan PR. Setiap dossier hadir sebagai buku fisik 3D yang dapat dibuka langsung untuk membaca profil dan logbook terkait.
                  </p>

                  {/* Dual CTA Group */}
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleOpenReader}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                      <span>Buka Buku Dossier</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('logbook', 'log-title')}
                      className="inline-flex items-center gap-2 px-5 py-3 border border-[#E8D5B7]/35 text-[#F4F0E8] font-mono-ui text-xs uppercase tracking-wider hover:border-[#E8D5B7] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CalendarPlus className="w-4 h-4 text-[#C9B8A0]" aria-hidden="true" />
                      <span>Kelola Logbook</span>
                    </button>
                  </div>
                </div>

                {/* Concise Informative Value Points & Live Tabular Metrics */}
                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-4 border-t border-[#E8D5B7]/14 pt-5">
                    <div>
                      <p className="font-mono-ui text-2xl font-medium text-[#E8D5B7]">
                        {String(dossiers.length).padStart(2, '0')}
                      </p>
                      <p className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mt-0.5">
                        Dossier Aktif
                      </p>
                    </div>
                    <div>
                      <p className="font-mono-ui text-2xl font-medium text-[#F4F0E8]">
                        {String(uniqueDeskCount).padStart(2, '0')}
                      </p>
                      <p className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mt-0.5">
                        Bidang Liputan
                      </p>
                    </div>
                    <div>
                      <p
                        className="font-mono-ui text-2xl font-medium text-[#F4F0E8]"
                        data-testid="hero-logbook-count"
                      >
                        {String(logbookEntries.length).padStart(2, '0')}
                      </p>
                      <p className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mt-0.5">
                        Catatan Logbook
                      </p>
                    </div>
                  </div>

                  {/* 3-Step Concise Guide */}
                  <ol className="border-t border-[#E8D5B7]/12 pt-5 space-y-3 text-sm text-[#BEB6AA]">
                    <li className="flex items-baseline gap-3">
                      <span className="font-mono-ui text-xs text-[#A78B71] shrink-0">
                        01.
                      </span>
                      <span>
                        <strong className="text-[#F4F0E8] font-medium">
                          Buka Dossier 3D:
                        </strong>{' '}
                        Klik buku atau tombol <em>Buka Buku</em>{' '}
                        untuk membaca profil &amp; arsip liputan secara utuh.
                      </span>
                    </li>
                    <li className="flex items-baseline gap-3">
                      <span className="font-mono-ui text-xs text-[#A78B71] shrink-0">
                        02.
                      </span>
                      <span>
                        <strong className="text-[#F4F0E8] font-medium">
                          Saring per Desk &amp; PH:
                        </strong>{' '}
                        Cocokkan jurnalis berdasarkan Production House dan bidang liputan di katalog atau rak 3D.
                      </span>
                    </li>
                    <li className="flex items-baseline gap-3">
                      <span className="font-mono-ui text-xs text-[#A78B71] shrink-0">
                        03.
                      </span>
                      <span>
                        <strong className="text-[#F4F0E8] font-medium">
                          Catat &amp; Ekspor Logbook:
                        </strong>{' '}
                        Simpan jadwal PressCon, pantau status tindak lanjut, dan unduh laporan CSV kapan saja.
                      </span>
                    </li>
                  </ol>
                </div>
              </div>

              {/* Right 7 Cols: Interactive 3D Openable Book Exhibition Stage */}
              <div
                id="panggung"
                className="scroll-mt-20 lg:col-span-7 flex flex-col border border-[#E8D5B7]/16 bg-[#0D0C0B] rounded-[2px] min-h-[540px] lg:min-h-[650px] overflow-hidden"
              >
                {/* Top Title Index Rail */}
                <div className="flex items-center gap-1 border-b border-[#E8D5B7]/14 bg-[#121110] px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => handleStepSelection(-1)}
                    aria-label="Jurnalis sebelumnya"
                    className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] text-[#C9B8A0] hover:text-[#F4F0E8] cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div
                    role="tablist"
                    aria-label="Indeks Dossier Jurnalis"
                    className="flex items-center gap-5 overflow-x-auto no-scrollbar flex-1 px-2"
                  >
                    {filteredDossiers.length === 0 ? (
                      <span className="font-mono-ui text-xs text-[#ABA396] py-2">
                        Tidak ada dossier pada filter saat ini
                      </span>
                    ) : (
                      filteredDossiers.map((item) => {
                        const active = item.id === selectedDossier.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => handleSelectDossier(item.id)}
                            className={`relative py-2.5 font-mono-ui text-[11px] uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                              active
                                ? 'text-[#E8D5B7] font-medium'
                                : 'text-[#8E8579] hover:text-[#F4F0E8]'
                            }`}
                          >
                            {item.name}
                            {active && (
                              <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#E8D5B7]" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStepSelection(1)}
                    aria-label="Jurnalis berikutnya"
                    className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] text-[#C9B8A0] hover:text-[#F4F0E8] cursor-pointer shrink-0"
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Unobstructed Central 3D Book Viewport */}
                <div className="relative flex-1 min-h-[380px] sm:min-h-[440px]">
                  <div
                    className="absolute inset-0 stage-warm-glow pointer-events-none"
                    aria-hidden="true"
                  />

                  <BookStage3D
                    dossiers={dossiers}
                    filteredIds={filteredIds}
                    selectedId={selectedDossier.id}
                    viewMode={viewMode}
                    lightPreset={lightPreset}
                    reducedMotion={reducedMotion}
                    pageTurnNonce={pageTurnNonce}
                    onSelectFromShelf={handleSelectFromShelf}
                    onOpenSelected={handleOpenReader}
                  />

                  {/* Subtle Non-Obstructive Corner Caption */}
                  <div className="pointer-events-none absolute left-5 bottom-4 max-w-[65%]">
                    <p className="font-mono-ui text-[10px] uppercase tracking-widest text-[#C9B8A0]">
                      {selectedDossier.ph} · {selectedDossier.desk}
                    </p>
                    <p
                      className="font-display italic text-2xl sm:text-3xl text-[#F4F0E8] leading-tight mt-0.5"
                      data-testid="stage-active-name"
                    >
                      {selectedDossier.name}
                    </p>
                  </div>

                  <div className="pointer-events-none absolute right-5 bottom-4 hidden sm:block">
                    <p className="font-mono-ui text-[10px] uppercase tracking-widest text-[#ABA396]">
                      {viewMode === 'shelf'
                        ? 'Geser / Klik Punggung Buku'
                        : 'Klik Buku untuk Membuka'}
                    </p>
                  </div>
                </div>

                {/* Unified Bottom Stage Control Bar (Opaque dark surface, zero backdrop-blur over WebGL) */}
                <div className="border-t border-[#E8D5B7]/14 bg-[#121110] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 font-mono-ui text-xs text-[#ABA396]">
                    <span data-testid="stage-counter">
                      {String(selectedIndexInFiltered + 1).padStart(2, '0')} /{' '}
                      {String(Math.max(1, filteredDossiers.length)).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-[#5C554C]">·</span>
                    <button
                      type="button"
                      onClick={() => setReducedMotion((prev) => !prev)}
                      className="text-[#ABA396] hover:text-[#F4F0E8] cursor-pointer whitespace-nowrap"
                    >
                      Gerak: {reducedMotion ? 'Ringkas' : 'Aktif'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenReader}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-[11px] font-medium uppercase tracking-wider hover:bg-[#F4E7CE] cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Buka Buku</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleShelf}
                      aria-pressed={viewMode === 'shelf'}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 border font-mono-ui text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                        viewMode === 'shelf'
                          ? 'border-[#E8D5B7] text-[#E8D5B7] bg-[#E8D5B7]/10'
                          : 'border-[#E8D5B7]/25 text-[#F4F0E8] hover:border-[#E8D5B7]'
                      }`}
                    >
                      <Library className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{viewMode === 'shelf' ? 'Tampilan Utama' : 'Tampilan Rak'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCycleLight}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E8D5B7]/25 text-[#C9B8A0] hover:border-[#E8D5B7] hover:text-[#F4F0E8] font-mono-ui text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
                    >
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cahaya: {LIGHT_LABELS[lightPreset]}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 2: ORGANIZED CATALOG & DOSSIER DETAIL
            =================================================================== */}
        <CatalogSection
          allDossiers={dossiers}
          filteredDossiers={filteredDossiers}
          selectedDossier={selectedDossier}
          search={search}
          phFilter={phFilter}
          deskFilter={deskFilter}
          onSearchChange={setSearch}
          onPhChange={setPhFilter}
          onDeskChange={setDeskFilter}
          onResetFilters={handleResetFilters}
          onSelectDossier={handleSelectDossier}
          onOpenBook={handleOpenReader}
          onOpenAgency={() => setModal({ type: 'agency', dossier: selectedDossier })}
          onScheduleForSelected={() => scrollToSection('logbook', 'log-title')}
          onAddCoverage={handleAddCoverage}
        />

        {/* ===================================================================
            SECTION 3: LOGBOOK PRESSCON MANAGER & AGENCY LIAISON
            =================================================================== */}
        <LogbookSection
          dossiers={dossiers}
          selectedDossierId={selectedDossier.id}
          entries={logbookEntries}
          onCreateEntry={handleCreateLogbookEntry}
          onCycleStatus={handleCycleLogbookStatus}
          onDeleteEntry={handleDeleteLogbookEntry}
          onOpenAgency={() => setModal({ type: 'agency', dossier: selectedDossier })}
          onCopyAgency={handleCopyAgency}
          onNotify={notify}
        />
      </main>

      {/* =====================================================================
          CONCISE EDITORIAL FOOTER
          ===================================================================== */}
      <footer className="border-t border-[#E8D5B7]/14 bg-[#0A0A0A] py-14">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-10 border-b border-[#E8D5B7]/12">
            <div className="max-w-2xl">
              <p className="font-mono-ui text-xs uppercase tracking-widest text-[#A78B71]">
                PressBook Manifesto
              </p>
              <p className="font-display italic text-2xl sm:text-3xl text-[#F4F0E8] mt-3 leading-snug">
                Mengubah daftar kontak media yang tercecer menjadi perpustakaan dossier visual dan logbook PressCon yang rapi, terverifikasi, dan siap ditindaklanjuti.
              </p>
            </div>
            <div className="flex flex-wrap gap-5 font-mono-ui text-xs uppercase tracking-wider text-[#ABA396]">
              <a href="#ringkasan" className="hover:text-[#F4F0E8]">
                Ringkasan
              </a>
              <a href="#panggung" className="hover:text-[#F4F0E8]">
                Panggung 3D
              </a>
              <a href="#katalog" className="hover:text-[#F4F0E8]">
                Katalog
              </a>
              <a href="#logbook" className="hover:text-[#F4F0E8]">
                Logbook
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 font-mono-ui text-xs text-[#7E766B]">
            <span>© 2026 PressBook — Know The Press. Own Your Connection.</span>
            <span>Humas Instansi, Kampus &amp; Konsultan PR</span>
          </div>
        </div>
      </footer>

      {/* Open Book Two-Page Archival Reader */}
      <ReaderSpreadModal
        open={viewMode === 'reader'}
        dossier={selectedDossier}
        relatedLogs={relatedLogsForSelected}
        pageIndex={pageIndex}
        onTurnPage={handleTurnPage}
        onClose={handleCloseReader}
        onOpenAgency={() => setModal({ type: 'agency', dossier: selectedDossier })}
        onSchedulePresscon={() => scrollToSection('logbook', 'log-title')}
      />

      {/* Agency Contact & Logbook Confirmation Modal */}
      <InfoModal
        modal={modal}
        onClose={() => setModal({ type: 'closed' })}
        onCopyAgency={handleCopyAgency}
        onGoToLogbook={() => scrollToSection('logbook', 'log-title')}
      />

      {/* Clean Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 border border-[#C9B8A0]/40 bg-[#141210] px-4 py-3 font-mono-ui text-xs text-[#F4F0E8] shadow-xl flex items-center gap-2"
        >
          <Check className="w-3.5 h-3.5 text-[#E8D5B7]" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
