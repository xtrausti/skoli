import data from './curriculum.json';

export type Concept = {
  id: string;
  chapter: number;
  section: string;
  en: string;
  is: string;
  suggested?: boolean;
  aliases?: string[];
  short: string;
  detail: string;
  points: string[];
  sourceBlocks: { label: string; text: string }[];
  example?: string;
  cue?: string;
  studyIds: string[];
  source: string;
  note?: string;
};

export type Study = {
  id: string;
  authors: string;
  year: string;
  title: string;
  question?: string;
  method?: string;
  finding?: string;
  conceptIds: string[];
  source: string;
  caution?: string;
};

export type Comparison = { ids: string[]; common: string; difference: string; cue?: string };

export const chapters = data.chapters;
export const concepts: Concept[] = data.concepts;
export const studies: Study[] = data.studies;
export const comparisons: Comparison[] = data.comparisons;
export const conceptById = new Map(concepts.map(c => [c.id, c]));
export const studyById = new Map(studies.map(s => [s.id, s]));
export const familiarity = ['Þarf að læra', 'Þarf upprifjun', 'Kann nokkuð vel', 'Kann mjög vel'];
export const modes = ['Hugtakaflakk', 'Tengdu saman', 'Hver er munurinn?', 'Veldu rétt svar'];
export const variants = [
  ['is', 'Enska í íslensku'], ['en', 'Íslenska í ensku'],
  ['definition', 'Hugtak og skilgreining'], ['example', 'Hugtak og dæmi'],
  ['researcher', 'Rannsakandi og rannsókn'], ['reverse', 'Rannsókn og rannsakandi'],
  ['finding', 'Rannsókn og niðurstaða'], ['year', 'Rannsókn og ártal'],
] as const;
export type Variant = typeof variants[number][0];
export type Skill = Exclude<Variant, 'reverse'> | 'compare' | 'quiz';
export type Progress = {
  familiarity: Record<string, number>;
  recalls: Record<string, Partial<Record<Skill, { errors: number; streak: number; due: number }>>>;
};
const storageKey = 'skoli-atferlishagfraedi-v1';
export function readProgress(): Progress {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (value?.familiarity && value?.recalls) return value;
  } catch { /* Browser storage is optional. */ }
  return { familiarity: {}, recalls: {} };
}
export function saveProgress(progress: Progress) {
  try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch { /* Keep in-memory progress. */ }
}
export function record(progress: Progress, id: string, skill: Skill, correct: boolean): Progress {
  const existing = progress.recalls[id] ?? {};
  const previous = existing[skill] ?? { errors: 0, streak: 0, due: 0 };
  const streak = correct ? previous.streak + 1 : 0;
  const days = correct ? [0, 1, 3, 7, 14, 30][Math.min(streak, 5)] : 0;
  const next = { errors: correct ? Math.max(0, previous.errors - 1) : previous.errors + 1, streak, due: Date.now() + days * 86400000 };
  return { ...progress, recalls: { ...progress.recalls, [id]: { ...existing, [skill]: next } } };
}

export function priority(progress: Progress, id: string, skill?: Skill) {
  const entries = progress.recalls[id] ?? {};
  const results = skill ? [entries[skill]] : Object.values(entries);
  const state = results.reduce((score, item) => score + (item ? item.errors * 8 + (item.due <= Date.now() ? 4 : -1) : 1), 0);
  return state + ([6, 5, 1, -1][progress.familiarity[id]] ?? 2);
}

export type Pair = { id: string; left: string; right: string; explanation: string; study?: Study };
export function pairsFor(items: Concept[], variant: Variant, offset = 0): Pair[] {
  if (variant === 'researcher' || variant === 'reverse' || variant === 'finding' || variant === 'year') {
    const ids = new Set(items.flatMap(c => c.studyIds));
    return studies.filter(s => ids.has(s.id)).flatMap(s => {
      const title = [s.title, s.year].filter(Boolean).join(' · ');
      const left = variant === 'researcher' ? [s.authors, s.year].filter(Boolean).join(' · ') : variant === 'year' ? s.title : title;
      const right = variant === 'researcher' ? s.title : variant === 'reverse' ? s.authors : variant === 'year' ? s.year : s.finding;
      return left && right ? [{ id: s.id, left, right, explanation: s.finding || s.method || s.source, study: s }] : [];
    });
  }
  return items.flatMap((c, i) => {
    const example = c.example || c.sourceBlocks.find(b => /^dæmi/i.test(b.label))?.text;
    const left = variant === 'en' ? c.is : (variant === 'definition' || variant === 'example') && (offset + i) % 2 ? c.is : c.en;
    const right = variant === 'is' ? c.is : variant === 'en' ? c.en : variant === 'definition' ? c.short : example;
    return right ? [{ id: c.id, left, right, explanation: c.short }] : [];
  });
}

export function shuffle<T>(items: readonly T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function distinctPairs(candidates: Pair[], limit = 5) {
  const left = new Set<string>();
  const right = new Set<string>();
  const apply = (s: string) => s.trim().toLocaleLowerCase('is');
  return candidates.filter(pair => {
    const a = apply(pair.left);
    const b = apply(pair.right);
    if (left.has(a) || right.has(b)) return false;
    left.add(a); right.add(b);
    return true;
  }).slice(0, limit);
}
