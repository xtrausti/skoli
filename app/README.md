# Námsver í atferlishagfræði

Hugtök á íslensku og ensku úr tíu köflum. Námsverið býður upp á Hugtakaflakk, Tengdu saman og Hver er munurinn?, ásamt rannsóknaskrá og upprifjun. Framvinda og þema vistast í vafranum.

Æfingarnar opnast með einföldum aðgangskóða sem geymist í vafraflipanum. Þetta er viðmótshindrun á opinberum statískum vef. Raunveruleg aðgangsstýring að námsefninu krefst auðkenningar á hýsingunni.

## Keyrsla og prófanir

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

GitHub Pages er stillt á `/skoli/`. `dist/` inniheldur sjálfstæðar birtingarskrár. Hash-slóðir leiða beint á kafla og hugtakaspjöld á statískri hýsingu. Gefðu út innihald `dist/` í rót birtingargreinar til að birta nýja útgáfu. Frumkóðinn getur legið í sérmöppu og er ekki hluti af keyrslu vefsins.

## Gagnaskrá

`src/curriculum.json` geymir kafla, kaflabundin hugtök, rannsóknir, samanburð og atriðaskrá úr glósunum. Bættu nýju hugtaki við með stöðugu auðkenni, kafla, báðum heitum, heimild og skýringu. Merktu `suggested` ef þýðing er tillaga. Merktu eigin dæmi sem `example`. Ný rannsókn þarf auðkenni og heimildartilvísun. Bættu hugtakaauðkennum í `conceptIds` og rannsóknarauðkenni í `studyIds` viðkomandi hugtaka. Bættu samanburði við með tveimur eða þremur hugtakaauðkennum.

`pnpm report` sýnir þekju eftir kafla og `pnpm report research` sýnir tengsl rannsóknarfærslna. Prófanir ganga úr skugga um að öll skráð hugtök liggi inni og að gagnatengsl virki í báðar áttir. Yfirferð frumheimilda er sérstakt verkefni og er merkt í skýrslunni þar sem ósamræmi finnst.
