import { readFileSync } from 'node:fs';

export const data = JSON.parse(readFileSync(new URL('../src/curriculum.json', import.meta.url), 'utf8'));
export const byId = new Map(data.concepts.map(c => [c.id, c]));
export const byStudy = new Map(data.studies.map(s => [s.id, s]));
export const compared = new Set(data.comparisons.flatMap(comparison => comparison.ids));
export const noComparison = c =>
  'Enginn sjálfstæður samanburður valinn. Hugtakið er æft í spjaldi og pörun undir „' + c.section + '“.';

export function coveredChapter(chapter) {
  const concepts = data.concepts.filter(c => c.chapter === chapter.id);
  const studyIds = new Set(concepts.flatMap(c => c.studyIds));
  return {
    concepts,
    source: data.inventory.filter(c => c.chapter === chapter.id),
    studies: [...studyIds].map(id => byStudy.get(id)),
    sources: concepts.flatMap(c => c.sourceBlocks.filter(b => /^(Dæmi|Rannsókn eða dæmi)/i.test(b.label))),
    translated: concepts.filter(c => c.suggested),
    generated: concepts.filter(c => c.example),
    compared: concepts.filter(c => compared.has(c.id)),
    without: concepts.filter(c => !compared.has(c.id)),
    flagged: concepts.filter(c => c.note),
  };
}
