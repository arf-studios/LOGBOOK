import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DOSSIERS, INITIAL_LOGBOOK_ENTRIES } from '../data/dossiers';
import {
  computeBookPageCurl,
  filterDossiers,
  filterLogbookEntries,
  formatLogbookCsv,
  nextLogbookStatus,
  sortLogbookEntries,
  stepDossierSelection,
  validateLogbookInput,
} from './pressbook';

test('filterDossiers matches by desk, PH, and coverage keywords', () => {
  const tech = filterDossiers(INITIAL_DOSSIERS, {
    search: '',
    ph: 'ALL',
    desk: 'Teknologi & Startup',
  });
  assert.equal(tech.length, 2);
  assert.deepEqual(
    tech.map((d) => d.name),
    ['Clara Kusuma', 'Farhan Hakim'],
  );

  const byKeyword = filterDossiers(INITIAL_DOSSIERS, {
    search: 'robotik',
    ph: 'ALL',
    desk: 'ALL',
  });
  assert.equal(byKeyword.length, 1);
  assert.equal(byKeyword[0].name, 'Nadia Putri');

  const none = filterDossiers(INITIAL_DOSSIERS, {
    search: 'tidak-ada-sama-sekali',
    ph: 'ALL',
    desk: 'ALL',
  });
  assert.equal(none.length, 0);
});

test('stepDossierSelection wraps cleanly forward and backward', () => {
  const firstId = INITIAL_DOSSIERS[0].id;
  const lastId = INITIAL_DOSSIERS[INITIAL_DOSSIERS.length - 1].id;

  assert.equal(
    stepDossierSelection(INITIAL_DOSSIERS, firstId, -1),
    lastId,
  );
  assert.equal(
    stepDossierSelection(INITIAL_DOSSIERS, lastId, 1),
    firstId,
  );
  assert.equal(stepDossierSelection([], firstId, 1), null);
});

test('validateLogbookInput rejects empty required fields and accepts valid input', () => {
  const bad = validateLogbookInput({
    title: 'ab',
    org: '',
    dossierId: '',
    location: '',
    date: '',
    time: '',
    status: 'Terjadwal',
    brief: 'pendek',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.org);
  assert.ok(bad.errors.location);
  assert.ok(bad.errors.brief);

  const good = validateLogbookInput({
    title: 'Peluncuran Laboratorium AI Kampus',
    org: 'Humas Universitas Indonesia',
    dossierId: 'jrn-04',
    location: 'Aula Utama Depok',
    date: '2026-12-20',
    time: '10:30',
    status: 'Terjadwal',
    brief: 'Undangan liputan peluncuran fasilitas riset kecerdasan buatan bersama rektorat.',
  });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('filterLogbookEntries and sortLogbookEntries order and narrow ledger properly', () => {
  const scheduled = filterLogbookEntries(INITIAL_LOGBOOK_ENTRIES, {
    status: 'Terjadwal',
    query: '',
  });
  assert.equal(scheduled.length, 1);
  assert.equal(scheduled[0].id, 'LOG-2601');

  const sorted = sortLogbookEntries(INITIAL_LOGBOOK_ENTRIES);
  assert.equal(sorted[0].date, '2026-12-14');
  assert.equal(sorted[sorted.length - 1].date, '2026-12-02');
});

test('formatLogbookCsv escapes commas and quotes correctly', () => {
  const csv = formatLogbookCsv([
    {
      ...INITIAL_LOGBOOK_ENTRIES[0],
      title: 'Briefing "AI", Riset, dan Kampus',
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('"Briefing ""AI"", Riset, dan Kampus"'));
});

test('computeBookPageCurl is zero at boundaries and peaks at midpoint', () => {
  assert.equal(computeBookPageCurl(0, 0.66, 0.5), 0);
  assert.equal(computeBookPageCurl(0.33, 0.66, 0), 0);
  assert.equal(computeBookPageCurl(0.33, 0.66, 1), 0);
  const peak = computeBookPageCurl(0.33, 0.66, 0.5, 0.085);
  assert.ok(Math.abs(peak - 0.085) < 1e-6);
});

test('nextLogbookStatus cycles statuses deterministically', () => {
  assert.equal(nextLogbookStatus('Terjadwal'), 'Ditindaklanjuti');
  assert.equal(nextLogbookStatus('Ditindaklanjuti'), 'Selesai');
  assert.equal(nextLogbookStatus('Selesai'), 'Terjadwal');
});
