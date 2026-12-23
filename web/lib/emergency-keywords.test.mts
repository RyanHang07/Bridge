// Unit tests for the 911 keyword check. Run: npm test (from web/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { find911ForCard, find911InMessage, find911Keywords, plainSymptoms, shouldShow911Banner } from './emergency-keywords.ts';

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

// Chat messages: what people type, not what doctors write.
const chat = (m: string) => find911InMessage(m).length > 0;

test('chat: plain English phrasings fire, with straight or curly apostrophes', () => {
  for (const m of [
    'She has chest pain. What do we do?',
    'her chest hurts',
    'Her chest feels tight',
    'pressure in her chest since lunch',
    'she collapsed in the kitchen',
    "She's not breathing",
    "she can't breathe",
    'she can\u2019t breathe', // the curly apostrophe phones type
    "she can't catch her breath",
    "she won't wake up",
    'should we call an ambulance',
    'When do we call 911?',
    'is she having a heart attack',
    'she seems confused and sweaty',
  ]) assert.ok(chat(m), m);
});

test('chat: Vietnamese and Spanish phrasings fire', () => {
  for (const m of [
    'Bà bị tức ngực',
    'ba khong tho duoc',
    'Bà ngã quỵ',
    'gọi cấp cứu không?',
    'Le duele el pecho',
    'No respira bien',
    'Está inconsciente',
    'Se cayó y no responde',
    'llamo a una ambulancia?',
  ]) assert.ok(chat(m), m);
});

test('chat: no negation skip, a missed emergency costs more than an extra card', () => {
  assert.ok(chat('no chest pain now, but is that normal?'));
  assert.ok(chat('She denies chest pain'));
});

test('chat: everyday questions and confusion about the app do not fire', () => {
  for (const m of [
    'What changed at this visit?',
    'Is she still taking lisinopril?',
    'What does deltoid mean?',
    'What should we watch for?',
    'When is the next visit?',
    'Is she getting worse?',
    "I'm confused about line 11",
    'this part is confusing',
    'Im a bit confused by the cards',
    'Cont CPAP nightly?',
  ]) assert.equal(chat(m), false, m);
});

test('the curly apostrophe now works in the note check too', () => {
  assert.ok(fires('Can\u2019t keep meds down since Tuesday.'));
});

test('the card says the signs in plain words, each once', () => {
  assert.deepEqual(plainSymptoms(find911Keywords(['Pt denies CP/SOB.', 'RTC/911: CP, SOB, syncope.', 'Chest pain: call 911.'])), ['chest pain', 'trouble breathing', 'fainting']);
  assert.deepEqual(plainSymptoms(find911Keywords(['Call 911 for slurred speech.'])), []);
});

test('every note keyword except 911 has plain words', () => {
  const lines = ['chest pain', 'trouble breathing', 'short of breath', 'fainting', 'confusion', "can't keep meds down", 'đau ngực', 'khó thở', 'ngất', 'lú lẫn', 'nôn hết thuốc', 'dolor de pecho', 'falta de aire', 'desmayo', 'confundida', 'vomita las pastillas', 'CP', 'SOB'];
  for (const l of lines) assert.equal(plainSymptoms(find911Keywords([l])).length, 1, l);
});

const card = (...lines: string[]) => plainSymptoms(find911ForCard(lines));

test("the 911 card lists the signs on the note's own 911 line, not a sign the note handles another way", () => {
  const note = [' Hypoglycemia sx reviewed: shaky, sweaty, confused -> eat', '   sugar, recheck.', ' RTC/911: CP, SOB, syncope.'];
  assert.deepEqual(card(...note), ['chest pain', 'trouble breathing', 'fainting']);
  assert.deepEqual(find911ForCard(note).map((h) => h.line).filter((n) => n !== 3), []);
  // On the 911 line itself, confusion counts.
  assert.deepEqual(card("ED/911: worse SOB, confusion, CP, can't keep meds down."), ['chest pain', 'trouble breathing', 'confusion', "can't keep medicine down"]);
});

test('the 911 card keeps wrapped lines and lists whole', () => {
  assert.deepEqual(card('Call 911 for chest pain,', '  fainting or confusion.', 'Pt was confused last week.'), ['chest pain', 'fainting', 'confusion']);
  assert.deepEqual(card('Call 911 if you have:', '- chest pain', '- trouble breathing', '- confusion', '', 'Eat well.'), ['chest pain', 'trouble breathing', 'confusion']);
  assert.deepEqual(card('Chest pain or fainting:', 'call 911.'), ['chest pain', 'fainting']);
});

test('the 911 card shows every sign when no 911 line names one', () => {
  assert.deepEqual(card('Clinic (408) 555-0911', 'Go to ER if CP or syncope.'), ['chest pain', 'fainting']);
  assert.deepEqual(card('Call 911 for slurred speech.', 'Go to ER if CP.'), ['chest pain']);
  assert.deepEqual(card('Return if SOB.'), ['trouble breathing']);
  // Signs on an ER line count beside a 911 line.
  assert.deepEqual(card('Call 911 for CP.', 'Eat well.', 'Go to the ER for confusion.', 'Dizzy, short of breath on stairs in May.'), ['chest pain', 'confusion']);
});
