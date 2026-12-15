// Unit tests for the 911 keyword check. Run: npm test (from web/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { find911Keywords, shouldShow911Banner } from './emergency-keywords.ts';

const fires = (line: string) => shouldShow911Banner([line]);

test('fires on every 911 line in the bake-off test set', () => {
  for (const line of [
    'RTC/911: CP, SOB, syncope.', // case 1 line 16
    "ED/911: worse SOB, confusion, CP, can't keep meds down.", // case 2 line 16
    'Call 911 if she gets short of breath or her lips turn blue.', // v2 phrasing
    'If pt passed out at home again -> 911.', // v2 phrasing
  ]) assert.ok(fires(line), line);
});

test('English symptoms without the number 911', () => {
  for (const line of [
    'Chest pain on exertion.',
    'Trouble breathing at night.',
    'Shortness of breath x2 days.',
    'She fainted in the kitchen.',
    'Pt passed out briefly.',
    'New confusion per daughter.',
    "Can't keep meds down since Tuesday.",
  ]) assert.ok(fires(line), line);
});

test('Vietnamese, with and without accents', () => {
  for (const line of [
    'Nếu bà bị đau ngực, gọi cấp cứu.',
    'neu ba bi dau nguc',
    'Bà khó thở khi đi bộ.',
    'ba kho tho',
    'Bà bị ngất xỉu hôm qua.',
    'ba bi xiu',
    'Bà có vẻ lú lẫn.',
    'Bà không giữ được thuốc, nôn hết thuốc.',
  ]) assert.ok(fires(line), line);
});

test('Spanish, with and without accents', () => {
  for (const line of [
    'Si tiene dolor de pecho, llame.',
    'Tiene dificultad para respirar.',
    'Le cuesta respirar al caminar.',
    'Se desmayó en la casa.',
    'se desmayo en la casa',
    'Perdió el conocimiento.',
    'Está confundida desde ayer.',
    'No puede retener los medicamentos.',
  ]) assert.ok(fires(line), line);
});

test('does not fire on negated symptoms or look-alike words', () => {
  for (const line of [
    'S: 78F f/u HTN, DM2. c/o fatigue x2 wks. Pt denies CP/SOB.', // case 1 line 5
    'Negative for chest pain.',
    'Paciente niega dolor de pecho.',
    'Cont CPAP nightly.', // CP inside a longer word
    'Hablamos sobre la dieta.', // "sob" inside "sobre"
    'BP 138/84  HR 76  Wt 118 lb',
    'Flu vaccine given today, L deltoid.',
    'Rx: Augmentin 875/125 mg PO BID x5d w/ food',
  ]) assert.equal(fires(line), false, line);
});

test('reports the line number and keyword for each hit', () => {
  const hits = find911Keywords(['A/P:', 'Cont amlodipine 5 mg.', 'RTC/911: CP, SOB, syncope.']);
  assert.ok(hits.length >= 4);
  assert.ok(hits.every((h) => h.line === 3));
  assert.deepEqual(new Set(hits.map((h) => h.keyword)), new Set(['911', 'fainting', 'CP (chest pain)', 'SOB (short of breath)']));
});

test('known trade-off: the low-sugar line fires on "confused"', () => {
  // Case 1 line 14 lists confusion as a low-sugar sign, not a 911 instruction. The keyword list
  // can't tell the difference, so the banner shows. Logged as a finding, not hidden.
  assert.ok(fires('Hypoglycemia sx reviewed: shaky, sweaty, confused -> eat'));
});
