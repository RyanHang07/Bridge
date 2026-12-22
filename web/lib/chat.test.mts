// The demo chat's recorded answers (content/demo/chat.ts). Run: npm test (from web/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chatItems, chatFor, answerFor } from '../content/demo/chat.ts';
import { missingLines, noteLines } from '../content/demo/case1.ts';
import { find911InMessage } from './emergency-keywords.ts';
import { seedQuestions } from '../content/demo/questions.ts';

const note = noteLines.map((l) => l.text).join('\n');
const all = chatItems.flatMap((i) => [i.answer, ...(i.missing ? [i.missing] : [])]);
const numbers = (s: string) => s.match(/\d+(?:[.,/-]\d+)*/g) ?? [];

test('every number in an answer is in the note, as written', () => {
  for (const a of all) for (const r of a.rows) for (const n of numbers(r.text)) assert.ok(note.includes(n), `${n} in "${r.text}"`);
});

test('every source is a real, non-empty note line, and every fact has one', () => {
  for (const a of all)
    for (const r of a.rows) {
      if (a.kind !== 'refusal') assert.ok(r.sources.length > 0, r.text);
      for (const n of r.sources) assert.ok(noteLines[n - 1]?.text.trim(), `line ${n}`);
    }
});

test('a refusal states no fact and cites nothing', () => {
  for (const a of all.filter((x) => x.kind === 'refusal')) {
    assert.equal(a.rows.length, 1);
    assert.deepEqual(a.rows[0].sources, []);
    assert.equal(numbers(a.rows[0].text).length, 0);
  }
});

test('"the note doesn\'t say" and refusals offer Add to questions', () => {
  for (const i of chatItems) if (['unknown', 'refusal'].includes(i.answer.kind)) assert.ok(i.answer.add, i.id);
});

test('only the chest pain question trips the 911 check, and it is the urgent one', () => {
  for (const i of chatItems) assert.equal(find911InMessage(i.q).length > 0, i.answer.kind === 'urgent', i.q);
  assert.ok(chatItems.some((i) => i.answer.kind === 'urgent'));
});

test('with part of the page missing, nothing is read from the missing lines', () => {
  for (const i of chatItems) {
    const a = answerFor(i, true);
    for (const r of a.rows)
      if (r.sources.some((n) => missingLines.includes(n))) {
        assert.ok(i.missing, `${i.id} needs a missing-photo answer`);
        assert.match(r.text, /missing from the photo/, r.text);
      }
  }
});

test('no diagnosis words and no new advice in the recorded answers', () => {
  for (const a of all) for (const r of a.rows) assert.doesNotMatch(r.text, /\b(you should|she should|diagnos|probably|likely|because of|caused by)\b/i, r.text);
});

test('he, she or they: the questions agree, and only the chest pain one trips 911', () => {
  const want = { she: 'Is she still taking lisinopril?', he: 'Is he still taking lisinopril?', they: 'Are they still taking lisinopril?' } as const;
  for (const p of ['she', 'he', 'they'] as const) {
    const items = chatFor(p);
    assert.equal(items.find((i) => i.id === 'lisinopril')!.q, want[p]);
    for (const i of items) assert.equal(find911InMessage(i.q).length > 0, i.answer.kind === 'urgent', i.q);
  }
  assert.equal(chatFor('they').find((i) => i.id === 'chest')!.q, 'They have chest pain. What do we do?');
});

test('questions for the clinic: one per askable flag, each citing a real line; the interpreter added by hand only where the model missed it', () => {
  const vi = seedQuestions('vi', 'she', false);
  const es = seedQuestions('es', 'she', false);
  assert.deepEqual(vi.map((q) => q.id).sort(), ['fatigue', 'interpreter', 'lisinopril']);
  assert.ok(vi.find((q) => q.id === 'interpreter')!.byHand);
  assert.ok(!es.find((q) => q.id === 'interpreter')!.byHand);
  for (const q of [...vi, ...es]) for (const l of q.lines) assert.ok(noteLines[l - 1]?.text.trim(), q.id);
  assert.ok(seedQuestions('vi', 'they', true).some((q) => q.id === 'handoff' && q.text.endsWith('with them?')));
  assert.match(seedQuestions('vi', 'they', false).find((q) => q.id === 'fatigue')!.text, /^They have felt/);
});
