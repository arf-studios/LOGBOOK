import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  AGENCY_CONTACT,
  type JournalistDossier,
  type LogbookEntry,
} from '../data/dossiers';

export type ModalState =
  | { type: 'closed' }
  | { type: 'agency'; dossier: JournalistDossier }
  | { type: 'confirmation'; entry: LogbookEntry };

interface InfoModalProps {
  modal: ModalState;
  onClose: () => void;
  onCopyAgency: () => void;
  onGoToLogbook: () => void;
}

export function InfoModal({
  modal,
  onClose,
  onCopyAgency,
  onGoToLogbook,
}: InfoModalProps) {
  useEffect(() => {
    if (modal.type === 'closed') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal.type, onClose]);

  if (modal.type === 'closed') return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      data-testid="info-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-[2px] border border-[#C9B8A0]/35 bg-[#121110] p-6 sm:p-7 text-[#F4F0E8] shadow-2xl max-h-[90svh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-[#E8D5B7]/14 pb-3.5">
          <h3
            id="info-modal-title"
            className="font-mono-ui text-xs uppercase tracking-widest text-[#C9B8A0]"
          >
            {modal.type === 'agency'
              ? 'Kontak Agensi Penyalur'
              : 'Konfirmasi Catatan Logbook'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex items-center gap-1 font-mono-ui text-xs uppercase tracking-wider text-[#ABA396] hover:text-[#F4F0E8] min-h-[36px] px-2 cursor-pointer"
          >
            <span>Tutup</span>
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {modal.type === 'agency' ? (
          <div className="mt-5">
            <p className="text-sm leading-relaxed text-[#D8D1C6]">
              Koordinasi undangan pers untuk{' '}
              <strong className="text-[#F4F0E8]">{modal.dossier.name}</strong> (
              {modal.dossier.ph} · {modal.dossier.desk}) disalurkan melalui meja agensi resmi PressBook.
            </p>

            <dl className="mt-5 border-t border-[#E8D5B7]/14 divide-y divide-[#E8D5B7]/10 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  PIC Agensi
                </dt>
                <dd className="font-medium">{AGENCY_CONTACT.pic}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  WhatsApp Desk
                </dt>
                <dd className="font-mono-ui">{AGENCY_CONTACT.whatsapp}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  Email Redaksi
                </dt>
                <dd className="font-mono-ui">{AGENCY_CONTACT.email}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  Kode Dossier
                </dt>
                <dd className="font-mono-ui text-[#E8D5B7]">{modal.dossier.code}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToLogbook();
                }}
                className="px-4 py-2.5 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] cursor-pointer whitespace-nowrap"
              >
                Catat di Logbook
              </button>
              <button
                type="button"
                onClick={() => {
                  onCopyAgency();
                  onClose();
                }}
                className="px-4 py-2.5 border border-[#E8D5B7]/35 font-mono-ui text-xs uppercase tracking-wider text-[#F4F0E8] hover:border-[#E8D5B7] cursor-pointer whitespace-nowrap"
              >
                Salin Kontak
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <p className="font-mono-ui text-xs uppercase tracking-widest text-[#E8D5B7]">
              Kode Tercatat: {modal.entry.id}
            </p>
            <h4 className="font-display text-2xl sm:text-3xl text-[#F4F0E8] mt-1.5 leading-snug">
              {modal.entry.title}
            </h4>
            <p className="text-sm text-[#ABA396] mt-1">{modal.entry.org}</p>

            <dl className="mt-5 border-t border-[#E8D5B7]/14 divide-y divide-[#E8D5B7]/10 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  Jurnalis / PH
                </dt>
                <dd className="text-right">{modal.entry.target}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  Jadwal
                </dt>
                <dd className="font-mono-ui text-right">
                  {modal.entry.date} · {modal.entry.time} WIB
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  Lokasi
                </dt>
                <dd className="text-right">{modal.entry.location}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="font-mono-ui text-[11px] uppercase tracking-wider text-[#ABA396]">
                  Status
                </dt>
                <dd className="font-mono-ui text-[#E8D5B7] text-right">
                  {modal.entry.status}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#E8D5B7] text-[#0A0A0A] font-mono-ui text-xs font-medium uppercase tracking-wider hover:bg-[#F4E7CE] cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
