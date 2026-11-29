import { byId, coveredChapter, data, noComparison } from './coverage.mjs';
const mode = process.argv[2];
if (mode === 'research') {
  console.log('# Tengsl hugtaka og rannsókna\n\nTengingar í gagnaskrá. Frumheimild þarf þar sem glósur eru óljósar. Athugið athugasemdir við viðkomandi hugtök.\n');
  for (const s of data.studies) {
    console.log('## ' + s.title + '\n');
    console.log('- Rannsakendur: ' + (s.authors || 'ótilgreindir'));
    console.log('- Ár: ' + (s.year || 'ótilgreint í glósum'));
    console.log('- Hugtök: ' + s.conceptIds.map(id => 'kafli ' + byId.get(id).chapter + ' / ' + byId.get(id).en).join(', '));
    console.log('- Heimildartilvísun: ' + s.source);
    if (s.method) console.log('- Aðferð: ' + s.method);
    if (s.finding) console.log('- Niðurstaða eða lýsing heimildar: ' + s.finding);
    if (s.caution) console.log('- Þarfnast yfirferðar: ' + s.caution);
    console.log();
  }
} else {
  console.log('# Þekja námsefnis\n\nKeyrt sjálfvirkt á samanburði gagnaskrár við atriðaskrá inngangsglósanna. Samantektartöflur og undirhugtök bæta við samhengi. Fjöldi heimildardæma telur merkta glósubálka, sem geta innihaldið rannsóknarlýsingu.\n');
  console.log('| Kafli | Atriði úr inngangi | Hugtakaspjöld | Hugtök í pörun | Hugtök í samanburði | Rannsóknir | Dæma- eða rannsóknarbálkar | Útskýringardæmi |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const ch of data.chapters) {
    const v = coveredChapter(ch);
    console.log('| ' + [ch.id, v.source.length, v.concepts.length, v.concepts.filter(c => c.en && c.is).length, v.compared.length, v.studies.length, v.sources.length, v.generated.length].join(' | ') + ' |');
  }
  console.log('\nSamtals ' + data.concepts.length + ' kaflabundin hugtakaspjöld, ' +
    new Set(data.concepts.map(c => c.en.toLowerCase())).size + ' einstök ensk hugtakaheiti og ' + data.studies.length + ' rannsóknarfærslur.');
  for (const ch of data.chapters) {
    const v = coveredChapter(ch);
    console.log('\n## ' + ch.id + '. ' + ch.is + '\n');
    console.log('- Hugtök sem fá tillögu að þýðingu: ' + (v.translated.map(c => c.en).join(', ') || 'engin'));
    console.log('- Rannsóknir án skýrs höfundar eða árs: ' + (v.studies.filter(s => !s.authors || !s.year).map(s => s.title).join(', ') || 'engar'));
    console.log('- Ný útskýringardæmi eru merkt á síðunni. Þau eru kennsludæmi og hafa ekki verið sannreynd sem rannsóknarniðurstöður.');
    for (const c of v.flagged) console.log('- ' + c.en + ': ' + c.note);
    for (const c of v.without) console.log('- ' + c.en + ': ' + noComparison(c));
  }
}
