import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  chapters, concepts, studies, comparisons, studyById, conceptById, familiarity, modes, variants,
  readProgress, saveProgress, record, priority, pairsFor, shuffle, distinctPairs,
} from './model';
import type { Concept, Study, Progress, Pair, Variant, Skill } from './model';
import './style.css';

type Props = { items: Concept[]; progress: Progress; update: React.Dispatch<React.SetStateAction<Progress>> };
const chapterName = (n: number) => chapters.find(c => c.id === n)?.is ?? '';
const conceptUrl = (c: Concept) => '#/kafli/' + c.chapter + '/hugtok/' + c.id;
const chapterUrl = (n: number) => '#/kafli/' + n;
const modePaths = ['hugtok', 'tengdu', 'munur'];

function StudyDetails({ study }: { study: Study }) {
  return <>
    <h4>{study.title}</h4>
    {study.authors && <details open><summary>Hver gerði rannsóknina?</summary><p>{study.authors}</p></details>}
    {study.year && <details open><summary>Hvenær?</summary><p>{study.year}</p></details>}
    {study.question && <p><strong>Rannsóknarspurning.</strong> {study.question}</p>}
    {study.method && <p><strong>Aðferð eða fræðilegt líkan.</strong> {study.method}</p>}
    {study.finding && <details open><summary>Hvað kom í ljós?</summary><p>{study.finding}</p></details>}
    {study.caution && <p className="notice">{study.caution}</p>}
    <p className="muted">{study.source}</p>
  </>;
}

function ConceptCard({ concept: c }: { concept: Concept }) {
  const [known, setKnown] = useState<string[]>([]);
  const hidden = (key: string, label: string, content: ReactNode) => known.includes(key)
    ? <button className="ghost reveal" onClick={() => setKnown(known.filter(k => k !== key))}>Sýna {label}</button>
    : content;
  const groups = [
    ...comparisons.filter(p => p.ids.includes(c.id)).flatMap(p => p.ids),
    ...concepts.filter(x => x.en.toLowerCase() === c.en.toLowerCase() || (x.chapter === c.chapter && x.section === c.section)).map(x => x.id),
  ];
  return <article className="paper concept">
    <div className="eyebrow">{c.section}</div>
    {hidden('en', 'enska heitið', <h2 lang="en">{c.en}</h2>)}
    {hidden('is', 'íslenska heitið', <div className="term">{c.is} {c.suggested && <small>tillaga að þýðingu</small>}</div>)}
    {c.aliases?.length ? <p className="muted">Einnig í glósum: {c.aliases.join(' · ')}</p> : null}
    <div className="controls recall" aria-label="Sjálfspróf">
      {[['en','ensku heiti'],['is','íslensku heiti'],['definition','skilgreiningu']].map(([key, label]) =>
        <button key={key} className="ghost" aria-pressed={known.includes(key)}
          onClick={() => setKnown(known.includes(key) ? known.filter(k => k !== key) : [...known, key])}>
          {known.includes(key) ? 'Sýna' : 'Fela'} {label}
        </button>)}
    </div>
    {hidden('definition', 'skilgreiningu', <><h3>Í stuttu máli</h3><p className="definition">{c.short}</p>
      {c.detail !== c.short && <details><summary>Nánari útskýring úr glósum</summary><p>{c.detail}</p></details>}
      {c.points.length > 0 && <><h3>Lykilatriði</h3><ul>{c.points.map(t => <li key={t}>{t}</li>)}</ul></>}
    </>)}
    {c.example && <><h3>Dæmi</h3><p><span className="tag">Útskýringardæmi</span> {c.example}</p></>}
    {c.sourceBlocks.length > 0 && <details><summary>Viðbótarefni úr glósum</summary>
      {c.sourceBlocks.map((b, i) => <div key={i}><h4>{b.label}</h4><p>{b.text}</p></div>)}
    </details>}
    {c.studyIds.length > 0 && <details className="research"><summary>Rannsóknin · {c.studyIds.length}</summary>
      {c.studyIds.map(id => <div key={id} className="study"><StudyDetails study={studyById.get(id)!} /></div>)}
    </details>}
    {c.note && <p className="notice">{c.note}</p>}
    <div className="cue"><strong>Mundu þetta</strong><p>{c.cue || c.short}</p></div>
    {groups.some(id => id !== c.id) && <><h3>Tengd hugtök</h3><div className="controls">
      {[...new Set(groups)].filter(id => id !== c.id).slice(0, 9).map(id => {
        const related = conceptById.get(id)!;
        return <a className="tag" key={id} href={conceptUrl(related)}>{related.en}</a>;
      })}</div></>}
    <p className="muted source">{c.source}</p>
  </article>;
}

function Explorer({ items, progress, update, current, daily }: Props & { current?: string; daily?: boolean }) {
  const [section, setSection] = useState('');
  const [level, setLevel] = useState('');
  const [index, setIndex] = useState(0);
  const subset = items.filter(c => (!section || c.section === section) && (!level || (progress.familiarity[c.id] ?? -1) === Number(level)));
  const found = current ? subset.findIndex(c => c.id === current) : -1;
  const pos = found >= 0 ? found : Math.min(index, Math.max(0, subset.length - 1));
  const c = subset[pos];
  function move(i: number) {
    if (current) location.hash = conceptUrl(subset[i]);
    else setIndex(i);
  }
  return <>
    {!daily && <div className="controls filters">
      <label>Undirflokkur<select value={section} onChange={e => { setSection(e.target.value); setIndex(0); }}>
        <option value="">Allir undirflokkar</option>{[...new Set(items.map(x => x.section))].map(s => <option key={s}>{s}</option>)}
      </select></label>
      <label>Staða<select value={level} onChange={e => { setLevel(e.target.value); setIndex(0); }}>
        <option value="">Öll hugtök</option><option value="-1">Ómetin</option>
        {familiarity.map((label, i) => <option key={label} value={i}>{label}</option>)}
      </select></label>
    </div>}
    {!c ? <p className="notice">Engin hugtök passa við síurnar.</p> : <>
      <div className="controls pager"><button className="ghost" onClick={() => move(pos - 1)} disabled={!pos}>Fyrra</button>
        <span>{pos + 1} af {subset.length}</span>
        <button className="ghost" onClick={() => move(pos + 1)} disabled={pos + 1 >= subset.length}>Næsta</button></div>
      <ConceptCard key={c.id} concept={c} />
      <fieldset className="paper"><legend>Hvernig gengur með hugtakið?</legend><div className="controls">
        {familiarity.map((label, i) => <button key={label} className="ghost" aria-pressed={progress.familiarity[c.id] === i}
          onClick={() => update(p => ({ ...p, familiarity: { ...p.familiarity, [c.id]: i } }))}>{label}</button>)}
      </div></fieldset>
    </>}
  </>;
}

function Matching({ items, progress, update, daily, count = 5 }: Props & { daily?: boolean; count?: number }) {
  const [variant, setVariant] = useState<Variant>('is');
  const [round, setRound] = useState(0);
  const [active, setActive] = useState<string>();
  const [done, setDone] = useState<string[]>([]);
  const [incorrect, setIncorrect] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ pair: Pair; type: 'wrong' | 'right' | 'hint' | 'reveal' }>();
  const [seed, setSeed] = useState(0);
  const skill: Skill = variant === 'reverse' ? 'researcher' : variant;
  const [snapshot, setSnapshot] = useState(progress);
  const pack = useMemo(() => {
    const pairs = pairsFor(items, variant, seed);
    const eligible = daily
      ? distinctPairs(shuffle(pairs).sort((a, b) => priority(snapshot, b.id, skill) - priority(snapshot, a.id, skill)), count)
      : shuffle(pairs);
    return eligible;
  }, [items, variant, daily, count, skill, snapshot, seed]);
  const left = useMemo(() => {
    if (!daily) return distinctPairs(pack);
    const remaining = pack.length - round * 5;
    const start = round && remaining < 3 ? pack.length - 3 : round * 5;
    return pack.slice(start, Math.min(start + 5, pack.length));
  }, [pack, daily, round]);
  const right = useMemo(() => shuffle(left), [left]);
  const target = left.find(p => p.id === active) ?? left.find(p => !done.includes(p.id));
  const nextDaily = (round + 1) * 5 < pack.length;
  function next(nextVariant = variant, reset = false) {
    setVariant(nextVariant);
    if (!daily || nextVariant !== variant || reset) {
      setSeed(s => s + 1); setRound(0); setSnapshot(progress);
    } else setRound(r => r + 1);
    setDone([]); setIncorrect([]); setActive(undefined); setFeedback(undefined);
  }
  function choose(pair: Pair) {
    if (!active || !target) return;
    if (target.id !== pair.id) {
      setFeedback({ pair: target, type: 'wrong' });
      if (!incorrect.includes(target.id)) update(p => record(p, target.id, skill, false));
      setIncorrect([...incorrect, target.id]);
      return;
    }
    if (!incorrect.includes(pair.id)) update(p => record(p, pair.id, skill, true));
    setDone([...done, pair.id]); setActive(undefined); setFeedback({ pair, type: 'right' });
  }
  return <div className="paper">
    <label>Æfing<select value={variant} onChange={e => next(e.target.value as Variant)}>
      {variants.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    {left.length < 3 ? <p className="notice">Það vantar þrjú ótvíræð pör fyrir þessa æfingu. Veldu aðra æfingu eða fleiri kafla.</p> : <>
      <p>Veldu atriði vinstra megin og mótsvar þess hægra megin.</p>
      {daily && <p className="muted">Æfingalota {round + 1} af {Math.ceil(pack.length / 5)} · {pack.length} tiltæk atriði</p>}
      <div className="matchgrid">
        <div aria-label="Atriði">{left.map(pair => <button className="match" key={pair.id} disabled={done.includes(pair.id)}
          aria-pressed={active === pair.id} onClick={() => setActive(pair.id)}>{done.includes(pair.id) ? '✓ ' : ''}{pair.left}</button>)}</div>
        <div aria-label="Svarmöguleikar">{right.map(pair => <button className="match" key={pair.id}
          disabled={!active || done.includes(pair.id)} onClick={() => choose(pair)}>{done.includes(pair.id) ? '✓ ' : ''}{pair.right}</button>)}</div>
      </div>
      <div className="controls pager">
        <button className="ghost" disabled={!target} onClick={() => target && setFeedback({ pair: target, type: 'hint' })}>Vísbending</button>
        <button className="ghost" disabled={!target} onClick={() => {
          if (!target) return;
          if (!incorrect.includes(target.id)) update(p => record(p, target.id, skill, false));
          setDone([...done, target.id]); setActive(undefined); setFeedback({ pair: target, type: 'reveal' });
        }}>Sýna svar</button>
        <button onClick={() => next(variant, daily && !nextDaily)} disabled={daily && done.length !== left.length}>
          {daily ? nextDaily ? 'Næsta lota' : 'Byrja aftur' : 'Ný pör'}
        </button>
      </div>
      <div aria-live="polite">
        {feedback && <div className="cue">
          <strong>{({ right: 'Rétt parað', wrong: 'Prófaðu aftur', hint: 'Vísbending', reveal: 'Rétt svar' })[feedback.type]}</strong>
          {feedback.type === 'reveal' && <p>{feedback.pair.left} · {feedback.pair.right}</p>}
          <p>{feedback.type === 'hint' ? 'Svarið byrjar á „' + feedback.pair.right.trim().slice(0, 3) + '…“.' : feedback.pair.explanation}</p>
          {feedback.pair.study && (feedback.type === 'right' || feedback.type === 'reveal') && <StudyDetails study={feedback.pair.study} />}
        </div>}
        {done.length === left.length && <p><strong>Öll pör leyst.</strong></p>}
      </div>
    </>}
  </div>;
}

const recognition: Record<string, string> = {
  '2-anchoring': 'Þátttakendur gefa hærra verðmat eftir að hafa séð háa tölu sem tengist hlutnum alls ekki.',
  '3-loss-aversion': 'Þú neitar peningakasti með möguleika á 1.000 króna vinningi eða jafnstóru tapi því tapið vegur meira í huganum.',
  '9-ethical-fading': 'Á fundi um laun er mismunun eingöngu rædd sem sparnaður og siðferðisspurningin verður ósýnileg.',
  '10-algorithmic-bias': 'Innsendar umsóknir fá kerfisbundið lægra mat vegna þess að þjálfunargögnin endurspegla eldri mismunun.',
};

function Compare({ items, progress, update, daily, count = 5 }: Props & { daily?: boolean; count?: number }) {
  const ids = new Set(items.map(c => c.id));
  const available = comparisons.filter(p => p.ids.some(id => ids.has(id)));
  const [snapshot] = useState(progress);
  const options = daily ? [...available].sort((a, b) =>
    Math.max(...b.ids.map(id => priority(snapshot, id, 'compare'))) - Math.max(...a.ids.map(id => priority(snapshot, id, 'compare')))).slice(0, count) : available;
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string>();
  const [show, setShow] = useState(false);
  const [studyMode, setStudyMode] = useState(false);
  const selected = options[Math.min(index, options.length - 1)];
  if (!selected) return <p className="notice">Enginn samanburður fyrir þetta úrval.</p>;
  const cards = selected.ids.map(id => conceptById.get(id)!);
  const correct = cards.find(c => recognition[c.id]);
  const example = correct && recognition[correct.id];
  function select(i: number) { setIndex(i); setAnswer(undefined); setShow(false); }
  const linked = [...new Set(cards.flatMap(c => c.studyIds))].map(id => studyById.get(id)!);
  return <div className="paper">
    <label>Samanburður<select value={index} onChange={e => select(Number(e.target.value))}>
      {options.map((p, i) => <option value={i} key={p.ids.join('|')}>{p.ids.map(id => conceptById.get(id)!.en).join(' · ')}</option>)}
    </select></label>
    <div className="comparegrid">{cards.map(c => <article className="inner" key={c.id}>
      <h3 lang="en">{c.en}</h3><div className="term">{c.is}</div><p>{c.short}</p>
      {c.points.length > 0 && <ul>{c.points.slice(0, 3).map(t => <li key={t}>{t}</li>)}</ul>}
      {c.example && <p><span className="tag">Útskýringardæmi</span> {c.example}</p>}
      {c.studyIds.length > 0 && <p>{c.studyIds.map(id => studyById.get(id)!.title).join(' · ')}</p>}
      <a href={conceptUrl(c)}>Opna hugtakaspjald</a>
    </article>)}</div>
    <h3>Hvað eiga hugtökin sameiginlegt?</h3><p>{selected.common}</p>
    <h3>Hver er lykilmunurinn?</h3><p>{selected.difference}</p>
    <div className="cue"><strong>Hvernig man ég muninn?</strong><p>{selected.cue || cards.map(c => c.is + ': ' + c.short).join(' / ')}</p></div>
    {linked.length > 1 && <details open={studyMode} onToggle={e => setStudyMode(e.currentTarget.open)}>
      <summary>Berðu saman tengdar rannsóknir</summary>
      <div className="comparegrid">{linked.map(s => <section key={s.id} className="inner"><StudyDetails study={s} /></section>)}</div>
    </details>}
    {correct && example && <details><summary>Prófaðu þig</summary><p>Hvaða hugtak skýrir þetta dæmi?</p><p>{example}</p>
      <div className="controls">{cards.map(c => <button className="ghost" key={c.id} onClick={() => {
        if (!answer && !show) update(p => record(p, correct.id, 'compare', c.id === correct.id));
        setAnswer(c.id);
      }}>{c.en}</button>)}<button onClick={() => { if (!answer && !show) update(p => record(p, correct.id, 'compare', false)); setShow(true); }}>Sýna svar</button></div>
      <div aria-live="polite">{(answer || show) && <p>{answer === correct.id ? 'Rétt. ' : show ? 'Svarið er ' + correct.en + '. ' : 'Prófaðu aftur. '}{selected.difference}</p>}</div>
    </details>}
    <div className="controls pager"><button className="ghost" disabled={index === 0} onClick={() => select(index - 1)}>Fyrri samanburður</button>
      <button disabled={index + 1 >= options.length} onClick={() => select(index + 1)}>Næsti samanburður</button></div>
  </div>;
}

function StudyIndex() {
  const [sort, setSort] = useState('chapter');
  const [filter, setFilter] = useState(0);
  const chapter = (s: Study) => Math.min(...s.conceptIds.map(id => conceptById.get(id)!.chapter));
  const label = (s: Study) => sort === 'year' ? s.year || '9999' : sort === 'author' ? s.authors || 'Ö' : sort === 'concept' ?
    s.conceptIds.map(id => conceptById.get(id)!.en).sort()[0] : String(chapter(s)).padStart(2, '0');
  return <><h1>Rannsóknaskrá</h1><div className="controls filters">
    <label>Kafli<select value={filter} onChange={e => setFilter(Number(e.target.value))}>
      <option value={0}>Allir kaflar</option>{chapters.map(c => <option key={c.id} value={c.id}>{c.id}. {c.is}</option>)}
    </select></label>
    <label>Raða eftir<select value={sort} onChange={e => setSort(e.target.value)}>
      <option value="chapter">Kafla</option><option value="author">Rannsakanda</option><option value="year">Ártali</option><option value="concept">Hugtaki</option>
    </select></label></div>
    {studies.filter(s => !filter || s.conceptIds.some(id => conceptById.get(id)!.chapter === filter))
      .sort((a, b) => label(a).localeCompare(label(b), 'is')).map(s => <details className="paper listing" key={s.id}>
        <summary><strong>{s.title}</strong> <span className="muted">{[s.authors, s.year].filter(Boolean).join(' · ')}</span></summary>
        <StudyDetails study={s} />
        <div className="controls">{s.conceptIds.map(id => {
          const c = conceptById.get(id)!;
          return <a className="tag" key={id} href={conceptUrl(c)}>{c.chapter}. {c.en}</a>;
        })}</div>
      </details>)}
  </>;
}

function Overview({ items, progress, base }: { items: Concept[]; progress: Progress; base: string }) {
  const reviewed = items.filter(c => progress.familiarity[c.id] !== undefined).length;
  const research = new Set(items.flatMap(c => c.studyIds)).size;
  return <>
    <div className="metrics"><span><strong>{items.length}</strong> hugtök</span>
      <span><strong>{research}</strong> rannsóknarfærslur</span><span><strong>{reviewed}/{items.length}</strong> hugtök metin</span></div>
    <div className="modegrid">
      {modes.map((mode, i) => <a className="paper action" key={mode} href={base + '/' + modePaths[i]}>
        <strong>{mode}</strong><span>{['Lestu hugtakaspjöld og rifjaðu upp.', 'Paraðu saman hugtök og rannsóknir.', 'Berðu saman skyld hugtök.'][i]}</span>
      </a>)}
    </div>
    <a className="button" href={base + '/upprifjun'}>Æfa aftur það sem ég kann ekki</a>
  </>;
}

function Review({ props }: { props: Props }) {
  const [count, setCount] = useState(5);
  const [mode, setMode] = useState(0);
  const [snapshot, setSnapshot] = useState(props.progress);
  const items = useMemo(() => [...props.items].sort((a,b) => priority(snapshot,b.id) - priority(snapshot,a.id)), [props.items, snapshot]);
  const shared = { ...props, items };
  const weak = [...variants.filter(([key]) => key !== 'reverse'), ['compare', 'Samanburður'] as const]
    .map(([key,label]) => ({ label, misses: Object.entries(props.progress.recalls).filter(([id]) => items.some(c => c.id === id || c.studyIds.includes(id))).reduce((total, [,skills]) => total + (skills[key as Skill]?.errors ?? 0), 0) }))
    .filter(x => x.misses).sort((a,b) => b.misses - a.misses);
  return <><p>Æfingin forgangsraðar atriðum sem þarfnast endurtekningar. Framvindan vistast í þessum vafra.</p>
    {!!weak.length && <p className="notice">Þarf helst upprifjun: {weak.map(w => w.label).join(' · ')}</p>}
    <div className="controls filters"><label>Fjöldi atriða<select value={count} onChange={e => { setCount(Number(e.target.value)); setSnapshot(props.progress); }}>
      {[5, 10, 20].map(n => <option key={n}>{n}</option>)}</select></label>
      <label>Námsaðferð<select value={mode} onChange={e => { setMode(Number(e.target.value)); setSnapshot(props.progress); }}>
        {modes.map((name,i) => <option key={name} value={i}>{name}</option>)}</select></label></div>
    {mode === 0 ? <Explorer key={count} {...shared} items={items.slice(0, count)} daily /> : mode === 1 ?
      <Matching key={count} {...shared} daily count={count} /> : <Compare key={count} {...shared} daily count={count} />}
  </>;
}

const gameCode = '1234';
const gameAccessKey = 'skoli-game-access-v1';

function readGameAccess() {
  try { return sessionStorage.getItem(gameAccessKey) === gameCode; }
  catch { return false; }
}

function GameGate({ unlock }: { unlock: () => void }) {
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.trim() === gameCode) unlock();
    else setInvalid(true);
  }

  return <form className="paper game-gate" onSubmit={submit}>
    <label htmlFor="game-code">Sláðu inn aðgangskóða til að hefja æfinguna.</label>
    <div className="controls">
      <input id="game-code" name="game-code" type="password" inputMode="numeric" pattern="[0-9]{4}"
        required value={code} aria-invalid={invalid}
        aria-describedby={invalid ? 'game-code-error' : undefined}
        onChange={event => { setCode(event.target.value); setInvalid(false); }} />
      <button type="submit">Opna æfingar</button>
    </div>
    {invalid && <p id="game-code-error" className="notice" role="alert">Rangur kóði. Prófaðu aftur.</p>}
  </form>;
}

function App() {
  const [path, setPath] = useState(location.hash);
  const [progress, update] = useState(readProgress);
  const [gameAccess, setGameAccess] = useState(readGameAccess);
  const [selected, setSelected] = useState<number[]>(chapters.map(c => c.id));
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('skoli-theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }
    catch { return 'light'; }
  });
  useEffect(() => {
    const change = () => { setPath(location.hash); window.scrollTo(0, 0); requestAnimationFrame(() => document.querySelector<HTMLElement>('main')?.focus()); };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('skoli-theme', theme); } catch { /* optional */ } }, [theme]);
  const [, , route, value, mode, conceptId] = path.split(/[#/]/);
  const chapter = route === 'kafli' ? chapters.find(c => c.id === Number(value)) : undefined;
  const isMixed = route === 'allir';
  const currentMode = isMixed ? value : mode;
  const items = useMemo(() => concepts.filter(c => chapter ? c.chapter === chapter.id : !isMixed || selected.includes(c.chapter)), [chapter, isMixed, selected]);
  const shared = { items, progress, update };
  const base = chapter ? chapterUrl(chapter.id) : '#/allir';
  function unlockGames() {
    try { sessionStorage.setItem(gameAccessKey, gameCode); } catch { /* Use in-memory access. */ }
    setGameAccess(true);
  }
  return <>
    <header className="header"><div className="frame bar">
      <a className="brand" href="#/">Atferlishagfræði <span>Námsver</span></a>
      <nav aria-label="Aðalvalmynd"><a href="#/">Kaflar</a><a href="#/rannsoknir">Rannsóknir</a>
        <button className="ghost theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? 'Ljóst' : 'Dökkt'}</button></nav>
    </div></header>
    <main tabIndex={-1} className="frame main">
      {route === 'rannsoknir' ? <StudyIndex /> : chapter || isMixed ? <>
        <div className="eyebrow">{chapter ? 'Kafli ' + chapter.id : 'Blandað námsefni'}</div>
        <h1>{chapter?.is ?? 'Allir kaflar'}</h1>
        {chapter && <p className="english" lang="en">{chapter.en}</p>}
        {isMixed && <fieldset className="paper"><legend>Veldu kafla</legend><div className="controls">
          <button className="ghost" onClick={() => setSelected(chapters.map(c => c.id))}>Velja alla</button>
          {chapters.map(c => <label className="check" key={c.id}><input type="checkbox" checked={selected.includes(c.id)} onChange={e =>
            setSelected(e.target.checked ? [...selected, c.id] : selected.filter(n => n !== c.id))} /> {c.id}</label>)}
        </div></fieldset>}
        {currentMode ? <>
          <nav className="controls tabs" aria-label="Námsaðferðir"><a className="tag" href={base}>Yfirlit</a>
            {modes.map((m, i) => <a key={m} className="tag" aria-current={currentMode === modePaths[i] ? 'page' : undefined} href={base + '/' + modePaths[i]}>{m}</a>)}
          </nav>
          <h2>{modes[modePaths.indexOf(currentMode)] ?? 'Upprifjun'}</h2>
          {!gameAccess ? <GameGate unlock={unlockGames} /> :
            currentMode === 'hugtok' ? <Explorer key={base} {...shared} current={conceptId} /> :
            currentMode === 'tengdu' ? <Matching key={base + selected.join(',')} {...shared} /> :
            currentMode === 'munur' ? <Compare key={base + selected.join(',')} {...shared} /> : <Review key={base + selected.join(',')} props={shared} />}
        </> : <>{chapter && <p className="lead">{chapter.summary}</p>}<Overview items={items} progress={progress} base={base} /></>}
      </> : <>
        <section className="hero"><div className="eyebrow">Námsver í atferlishagfræði</div>
          <h1>Skildu hvernig fólk tekur ákvarðanir.</h1>
          <p>Farðu yfir hugtök á íslensku og ensku, tengdu þau við rannsóknir og æfðu þig í að greina skyld hugtök.</p>
          <div className="controls"><a className="button" href="#/allir">Blandað námsefni</a><a className="ghost" href="#/allir/upprifjun">Upprifjun</a></div>
        </section>
        <h2>Veldu kafla</h2>
        <div className="chaptergrid">{chapters.map(ch => {
          const all = concepts.filter(c => c.chapter === ch.id);
          const rated = all.filter(c => progress.familiarity[c.id] !== undefined).length;
          return <a className="paper chapter" key={ch.id} href={chapterUrl(ch.id)} data-accent={ch.id % 5}>
            <div className="eyebrow">Kafli {ch.id}</div><h3>{ch.is}</h3><p lang="en">{ch.en}</p>
            <div className="chapterfoot"><span>{all.length} hugtök</span><span>{rated} metin</span></div>
          </a>;
        })}</div>
      </>}
    </main>
    <footer className="frame footer">Námsver í atferlishagfræði <span>Framvinda vistast í þessum vafra.</span></footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
