import { useState, type FormEvent } from 'react';
import { BookOpen, CalendarPlus, Phone, Plus, RotateCcw, Search } from 'lucide-react';
import type { JournalistDossier } from '../data/dossiers';

interface CatalogSectionProps {
  allDossiers: JournalistDossier[];
  filteredDossiers: JournalistDossier[];
  selectedDossier: JournalistDossier;
  search: string;
  phFilter: string;
  deskFilter: string;
  onSearchChange: (value: string) => void;
  onPhChange: (value: string) => void;
  onDeskChange: (value: string) => void;
  onResetFilters: () => void;
  onSelectDossier: (id: string) => void;
  onOpenBook: () => void;
  onOpenAgency: () => void;
  onScheduleForSelected: () => void;
  onAddCoverage: (
    dossierId: string,
    payload: { date: string; format: string; title: string; note: string },
  ) => void;
}

export function CatalogSection({
  allDossiers,
  filteredDossiers,
  selectedDossier,
  search,
  phFilter,
  deskFilter,
  onSearchChange,
  onPhChange,
  onDeskChange,
  onResetFilters,
  onSelectDossier,
  onOpenBook,
  onOpenAgency,
  onScheduleForSelected,
  onAddCoverage,
}: CatalogSectionProps) {
  const [showAddCoverage, setShowAddCoverage] = useState(false);
  const [covTitle, setCovTitle] = useState('');
  const [covFormat, setCovFormat] = useState('Liputan PressCon');
  const [covDate, setCovDate] = useState('08 Des 2026');
  const [covNote, setCovNote] = useState('');
  const [covError, setCovError] = useState('');

  const phOptions = Array.from(new Set(allDossiers.map((d) => d.ph)));
  const deskOptions = Array.from(new Set(allDossiers.map((d) => d.desk)));
  const hasActiveFilter =
    search.trim() !== '' || phFilter !== 'ALL' || deskFilter !== 'ALL';

  const handleAddCoverageSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (covTitle.trim().length < 4 || covNote.trim().length < 6) {
      setCovError('Judul liputan minimal 4 karakter dan ringkasan minimal 6 karakter.');
      return;
    }
    onAddCoverage(selectedDossier.id, {
      date: covDate.trim() || '08 Des 2026',
      format: covFormat.trim() || 'Liputan PressCon',
      title: covTitle.trim(),
      note: covNote.trim(),
    });
    setCovTitle('');
    setCovNote('');
    setCovError('');
    setShowAddCoverage(false);
  };

  return (
    <section
      id="katalog"
      aria-labelledby="katalog-heading"
      className="scroll-mt-16 border-t border-[#E8D5B7]/14 bg-[#100F0D] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
        {/* Section Header + Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E8D5B7]/14">
          <div className="max-w-xl">
            <p className="font-mono-ui text-xs tracking-widest uppercase text-[#A78B71]">
              01. Katalog Dossier &amp; Filter Redaksi
            </p>
            <h2
              id="katalog-heading"
              className="font-display text-3xl sm:text-4xl text-[#F4F0E8] mt-2 leading-tight [text-wrap:balance]"
            >
              Profil Jurnalis &amp; <span className="italic text-[#C9B8A0]">Riwayat Liputan</span>
            </h2>
          </div>

          <p
            className="font-mono-ui text-xs text-[#ABA396] tracking-wider uppercase"
            data-testid="catalog-count"
          >
            Menampilkan {filteredDossiers.length} dari {allDossiers.length} profil terkurasi
          </p>
        </div>

        {/* Clean Unboxed Editorial Filter Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-6 border-b border-[#E8D5B7]/12 items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="catalog-search"
              className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
            >
              Cari Jurnalis, Topik, atau Kota
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#A78B71] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Misal: Riset, Ekonomi, Kampus, AI..."
                className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] pl-6 pr-2 py-2.5 text-sm text-[#F4F0E8] placeholder:text-[#746D63] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="catalog-ph"
              className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
            >
              Production House / Media
            </label>
            <select
              id="catalog-ph"
              value={phFilter}
              onChange={(e) => onPhChange(e.target.value)}
              className="w-full bg-[#100F0D] border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2.5 text-sm text-[#F4F0E8] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Production House</option>
              {phOptions.map((ph) => (
                <option key={ph} value={ph}>
                  {ph}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="catalog-desk"
              className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1.5"
            >
              Bidang Liputan
            </label>
            <select
              id="catalog-desk"
              value={deskFilter}
              onChange={(e) => onDeskChange(e.target.value)}
              className="w-full bg-[#100F0D] border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-2.5 text-sm text-[#F4F0E8] focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Bidang Liputan</option>
              {deskOptions.map((desk) => (
                <option key={desk} value={desk}>
                  {desk}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={onResetFilters}
              disabled={!hasActiveFilter}
              className="inline-flex items-center justify-center gap-1.5 font-mono-ui text-xs uppercase tracking-wider px-3 min-h-[42px] border border-[#E8D5B7]/25 text-[#C9B8A0] hover:border-[#E8D5B7] hover:text-[#F4F0E8] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap w-full md:w-auto"
              aria-label="Reset filter katalog"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Empty State or Selected Dossier 5/7 Split */}
        {filteredDossiers.length === 0 ? (
          <div
            className="py-14 border-b border-[#E8D5B7]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            data-testid="catalog-empty-state"
          >
            <div>
              <p className="font-mono-ui text-xs uppercase tracking-widest text-[#C9B8A0]">
                Jurnalis Tidak Ditemukan
              </p>
              <p className="text-base text-[#ABA396] mt-1.5">
                Tidak ada profil yang cocok dengan kombinasi kata kunci, Production House, atau bidang liputan tersebut.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-5 py-2.5 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] cursor-pointer whitespace-nowrap shrink-0"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 py-12 border-b border-[#E8D5B7]/14 items-start">
            {/* Left 5 Cols: Tactile Cover Specimen */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <div
                className="relative max-w-sm rounded-[2px] border border-[#E8D5B7]/25 p-7 sm:p-8 aspect-[0.75] flex flex-col justify-between shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                style={{
                  background: `linear-gradient(155deg, ${selectedDossier.theme.clothAccent} 0%, ${selectedDossier.theme.coverBg} 55%, #12100E 100%)`,
                  color: selectedDossier.theme.coverFg,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className="font-mono-ui text-xs tracking-widest uppercase"
                      style={{ color: selectedDossier.theme.foil }}
                    >
                      {selectedDossier.code} · {selectedDossier.ph}
                    </p>
                    <p className="font-mono-ui text-[11px] tracking-wider uppercase opacity-75 mt-1">
                      {selectedDossier.desk}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-display italic text-4xl sm:text-[42px] leading-[1.06]">
                    {selectedDossier.name}
                  </h3>
                  <p className="text-sm opacity-85 mt-3">{selectedDossier.role}</p>
                </div>

                <div
                  className="pt-4 border-t font-mono-ui text-[11px] tracking-wider uppercase flex items-center justify-between"
                  style={{ borderColor: `${selectedDossier.theme.foil}55` }}
                >
                  <span>{selectedDossier.city}</span>
                  <span>{selectedDossier.experience}</span>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Editorial Profile & Coverage Timeline */}
            <div className="lg:col-span-7">
              <p className="font-mono-ui text-xs tracking-widest uppercase text-[#A78B71]">
                Dossier Aktif · {selectedDossier.code}
              </p>
              <h3 className="font-display text-3xl sm:text-4xl text-[#F4F0E8] mt-2 leading-tight">
                {selectedDossier.name}
              </h3>
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#D8D1C6] max-w-2xl">
                {selectedDossier.summary}
              </p>

              {/* Clean Hairline Definition List */}
              <dl className="mt-7 border-t border-[#E8D5B7]/14 divide-y divide-[#E8D5B7]/10 max-w-2xl text-sm">
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="font-mono-ui text-xs uppercase tracking-wider text-[#ABA396]">
                    Production House
                  </dt>
                  <dd className="sm:col-span-2 font-medium text-[#F4F0E8]">
                    {selectedDossier.ph}
                  </dd>
                </div>
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="font-mono-ui text-xs uppercase tracking-wider text-[#ABA396]">
                    Bidang Liputan
                  </dt>
                  <dd className="sm:col-span-2 text-[#E2DBD0]">
                    {selectedDossier.desk}
                  </dd>
                </div>
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="font-mono-ui text-xs uppercase tracking-wider text-[#ABA396]">
                    Basis &amp; Pengalaman
                  </dt>
                  <dd className="sm:col-span-2 text-[#E2DBD0]">
                    {selectedDossier.city} · {selectedDossier.experience}
                  </dd>
                </div>
              </dl>

              {/* Primary Dossier Actions */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenBook}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Buka Buku 3D</span>
                </button>
                <button
                  type="button"
                  onClick={onScheduleForSelected}
                  className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#E8D5B7]/35 text-[#F4F0E8] font-mono-ui text-xs uppercase tracking-wider hover:border-[#E8D5B7] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-[#C9B8A0]" aria-hidden="true" />
                  <span>Jadwalkan PressCon</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAgency}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-[#C9B8A0] font-mono-ui text-xs uppercase tracking-wider hover:text-[#F4F0E8] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kontak Agensi</span>
                </button>
              </div>

              {/* Coverage History + Quick Log Addition */}
              <div className="mt-10 max-w-2xl">
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E8D5B7]/14">
                  <h4 className="font-mono-ui text-xs uppercase tracking-widest text-[#C9B8A0]">
                    Riwayat Liputan ({selectedDossier.coverage.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowAddCoverage((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 font-mono-ui text-xs uppercase tracking-wider text-[#C9B8A0] hover:text-[#F4F0E8] cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showAddCoverage ? 'Batal' : 'Tambah Catatan'}</span>
                  </button>
                </div>

                {showAddCoverage && (
                  <form
                    onSubmit={handleAddCoverageSubmit}
                    className="py-5 border-b border-[#E8D5B7]/14 space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="cov-date"
                          className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1"
                        >
                          Tanggal
                        </label>
                        <input
                          id="cov-date"
                          type="text"
                          value={covDate}
                          onChange={(e) => setCovDate(e.target.value)}
                          className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-1.5 text-sm text-[#F4F0E8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cov-format"
                          className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1"
                        >
                          Format Liputan
                        </label>
                        <input
                          id="cov-format"
                          type="text"
                          value={covFormat}
                          onChange={(e) => setCovFormat(e.target.value)}
                          className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-1.5 text-sm text-[#F4F0E8] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="cov-title"
                        className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1"
                      >
                        Judul Liputan
                      </label>
                      <input
                        id="cov-title"
                        type="text"
                        value={covTitle}
                        onChange={(e) => setCovTitle(e.target.value)}
                        placeholder="Judul artikel, siaran, atau wawancara..."
                        className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-1.5 text-sm text-[#F4F0E8] placeholder:text-[#746D63] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cov-note"
                        className="block font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396] mb-1"
                      >
                        Catatan Ringkas
                      </label>
                      <input
                        id="cov-note"
                        type="text"
                        value={covNote}
                        onChange={(e) => setCovNote(e.target.value)}
                        placeholder="Narasumber utama atau hasil publikasi..."
                        className="w-full bg-transparent border-b border-[#E8D5B7]/25 focus:border-[#E8D5B7] py-1.5 text-sm text-[#F4F0E8] placeholder:text-[#746D63] focus:outline-none"
                      />
                    </div>
                    {covError && (
                      <p className="text-xs text-[#E8A598]" role="alert">
                        {covError}
                      </p>
                    )}
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] cursor-pointer"
                    >
                      Simpan ke Dossier
                    </button>
                  </form>
                )}

                <div className="divide-y divide-[#E8D5B7]/10">
                  {selectedDossier.coverage.map((item) => (
                    <article key={item.id} className="py-4">
                      <p className="font-mono-ui text-[11px] tracking-wider uppercase text-[#A78B71]">
                        {item.date} · {item.format}
                      </p>
                      <h5 className="font-display text-xl text-[#F4F0E8] mt-1 leading-snug">
                        {item.title}
                      </h5>
                      <p className="text-sm text-[#ABA396] mt-1.5 leading-relaxed">
                        {item.note}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Scannable Accessible Directory Table */}
        {filteredDossiers.length > 0 && (
          <div className="pt-10">
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <h3 className="font-mono-ui text-xs uppercase tracking-widest text-[#A78B71]">
                Direktori Lengkap Jurnalis
              </h3>
              <span className="font-mono-ui text-[11px] text-[#ABA396]">
                Pilih baris untuk menampilkan dossier
              </span>
            </div>

            <div className="border-t border-[#E8D5B7]/14 divide-y divide-[#E8D5B7]/10">
              {filteredDossiers.map((item, idx) => {
                const isSelected = item.id === selectedDossier.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectDossier(item.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left py-4 px-3 grid grid-cols-12 gap-3 items-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E8D5B7]/[0.08] text-[#F4F0E8]'
                        : 'hover:bg-[#E8D5B7]/[0.04] text-[#D8D1C6]'
                    }`}
                  >
                    <span className="col-span-2 sm:col-span-1 font-mono-ui text-xs text-[#A78B71]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="col-span-6 sm:col-span-4 font-display text-xl text-[#F4F0E8] truncate">
                      {item.name}
                    </span>
                    <span className="hidden sm:block sm:col-span-3 font-mono-ui text-xs uppercase tracking-wider text-[#C9B8A0] truncate">
                      {item.ph}
                    </span>
                    <span className="hidden md:block md:col-span-2 text-xs text-[#ABA396] truncate">
                      {item.desk}
                    </span>
                    <span className="col-span-4 sm:col-span-2 font-mono-ui text-xs text-right text-[#ABA396] whitespace-nowrap">
                      {item.coverage.length} Liputan →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
