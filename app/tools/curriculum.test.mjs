import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, byStudy, coveredChapter, data } from './coverage.mjs';

test('all ten chapters and all extracted glossary headings resolve to bilingual cards', () => {
  assert.deepEqual(data.chapters.map(c => c.id), [1,2,3,4,5,6,7,8,9,10]);
  assert.equal(byId.size, data.concepts.length);
  for (const chapter of data.chapters) {
    const v = coveredChapter(chapter);
    assert.ok(chapter.en && chapter.is && chapter.summary.length > 70);
    assert.ok(v.source.length && v.compared.length);
    for (const source of v.source) assert.equal(byId.get(source.id)?.chapter, chapter.id, source.heading);
    for (const c of v.concepts) assert.ok(c.en && c.is && c.short && c.source, c.id);
  }
  for (const c of data.combinedSourceCards) for (const id of c.handledAs) assert.ok(byId.has(c.chapter + '-' + id));
});

test('research links are accurate in both directions and point to complete records', () => {
  assert.equal(byStudy.size, data.studies.length);
  for (const s of data.studies) {
    assert.ok(s.title && s.source && (s.authors || s.finding), s.id);
    for (const id of s.conceptIds) assert.ok(byId.get(id)?.studyIds.includes(s.id), id);
  }
  for (const c of data.concepts) for (const id of c.studyIds) assert.ok(byStudy.get(id)?.conceptIds.includes(c.id), id);
});

test('each comparison links two or three different known concept cards', () => {
  for (const c of data.comparisons) {
    assert.ok(c.ids.length === 2 || c.ids.length === 3);
    assert.equal(new Set(c.ids).size, c.ids.length);
    assert.ok(c.common && c.difference && c.ids.every(id => byId.has(id)));
  }
});
