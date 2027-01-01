// Shared Content Policy for NiniAnimeNox (used by catalog cleaner AND hidden backend sync agent)
// Blocks:
// 1. Poems / nursery rhymes / kids songs / balgeet / moral stories
// 2. Indian-made cartoons & regional kids rhyme channels
// 3. Fake / spam / blog listicle / live-action non-animated / raw HTML entries
// Also classifies clean non-movie international cartoons into type="Cartoon".

export const BLOCKED_SOURCE_NAMES = new Set([
  "Kids One",
  "Cartoon4kids",
  "Chhota Bheem",
  "Super Bheem",
  "Chotoonz TV",
  "Cartoon Hindi Hub",
  "Saihej Motion",
  "IndianToon",
  "Cartoon Pakistan",
]);

export const POEM_TITLE_PATTERNS = [
  /\bnursery\s*rhyme/i,
  /\bhindi\s*rhyme/i,
  /\bkids?\s*rhyme/i,
  /\brhyme(s)?\s*(for\s*kids|collection|song)/i,
  /\bpoem(s)?\s*(for\s*kids|in\s*hindi|collection|hindi)/i,
  /\b(kids?|baby|children)\s*song(s)?\b/i,
  /\blullab(y|ies)\b/i,
  /\b(abc|alphabet)\s*song/i,
  /\bphonics\b/i,
  /\bbal\s*geet\b/i,
  /\bbalgeet\b/i,
  /\bkavita(yein|en|karane)?\b/i,
  /\bmoral\s*(stor(y|ies)|lesson(s)?)\b/i,
  /\b(english|hindi|bedtime|funny)\s*stor(y|ies)\s*(for\s*kids|for\s*children)\b/i,
  /\bstory\s*for\s*(kids|children)\b/i,
  /\bhindi\s*kahani(ya|yan|yaan)?\b/i,
  /\bgood\s*(manners|habits)\s*for\s*(kids|children)\b/i,
  /\bbad\s*habits.*for\s*kids\b/i,
  /\bhealthy\s*unhealthy\s*food\b/i,
  /\blearn\s*(english|italian|french|hindi|numbers|colors)\s*for\s*(kids|children)\b/i,
  /\bfun\s*fact\s*series\b/i,
  /\bchanda\s*mama\b/i,
  /\blakdi\s*ki\s*kathi\b/i,
  /\bmachli\s*jal\s*ki\s*rani\b/i,
  /\btitli\s*udi\b/i,
  /\bnani\s*teri\s*morni\b/i,
  /\bhathi\s*raja\b/i,
  /\bbandar\s*mama\b/i,
  /\btwinkle\s*twinkle\b/i,
  /\bjohny\s*johny\b/i,
  /\bbaba\s*black\s*sheep\b/i,
  /\bhumpty\s*dumpty\b/i,
  /\bwheels\s*on\s*the\s*bus\b/i,
  /\bchuchu\s*tv\b/i,
  /\binfobells\b/i,
  /\bkiddiestv\b/i,
  /\bjingle\s*toons\b/i,
  /\bmagicbox\s*hindi\b/i,
  /\bvideogyan\b/i,
  /\bshemaroo\s*kids\b/i,
  /\brajshri\s*kids\b/i,
  /\bwow\s*kidz\b/i,
  /\bperiwinkle\b/i,
  /\bmocomi\s*kids\b/i,
  /\bkids\s*channel\s*india\b/i,
];

export const INDIAN_CARTOON_PATTERNS = [
  /\bchh?ota\s*bheem\b/i,
  /\bsuper\s*bheem\b/i,
  /\bmighty\s*(little\s*)?bheem/i,
  /\bbheem\s*(in\s*the\s*city|aur|and|vs|ki|ka)\b/i,
  /\bmighty\s*raju\b/i,
  /\bmotu\s*(aur|and|&)?\s*patlu\b/i,
  /\bvir\s*the\s*robot\s*boy\b/i,
  /\blittle\s*singham\b/i,
  /\bchacha\s*bhatija\b/i,
  /\broll\s*no\.?\s*21\b/i,
  /\bkris\s+in\s+/i,
  /\bpakdam\s*pakdai\b/i,
  /\bgattu\s*battu\b/i,
  /\bselfie\s*with\s*bajrangi\b/i,
  /\bfukrey\s*boyz/i,
  /\bgolmaal\s*jr\b/i,
  /\bbandbudh\s*(aur|and)?\s*budbak\b/i,
  /\bkeymon\s*ache\b/i,
  /\bhoney\s*bunny\s*(ka|in|and|&)?/i,
  /\bsab\s*jholmaal\s*hai\b/i,
  /\btitoo\b/i,
  /\bchikoo\s*(aur|and)?\s*bunty\b/i,
  /\bpinaki\s*(&|and)?\s*happy\b/i,
  /\bgadget\s*guru\s*ganesha\b/i,
  /\bekans\b/i,
  /\bguru\s*(aur|and)?\s*bhole\b/i,
  /\bkisna\b/i,
  /\bbal\s*(hanuman|ganesh|krishna)\b/i,
  /\bchh?ota\s*(krishna|hanuman)\b/i,
  /\blittle\s*krishna\b/i,
  /\bkrishna\s*(aur|and)?\s*balram\b/i,
  /\b(return|legend)\s*of\s*hanuman\b/i,
  /\bhanuman\s*da\s*damdaar\b/i,
  /\bakbar\s*(and|aur|&)?\s*birbal\b/i,
  /\btenali\s*rama\b/i,
  /\bpanchatantra\b/i,
  /\bvikram\s*(and|aur|&)?\s*betal\b/i,
  /\bchotoonz\b/i,
  /\brat[\s-]?a[\s-]?tat\b/i,
  /\bshaktimaan\b/i,
  /\bbaahubali\b/i,
  /\bbahubali\b/i,
  /\bchacha\s*chaudhary\b/i,
  /\bdashavatar\b/i,
  /\bghatotkach\b/i,
  /\blava\s*kusa\b/i,
  /\bluv\s*kush+\b/i,
  /\barjun\s*the\s*warrior\s*prince\b/i,
  /\bdelhi\s*safari\b/i,
  /\broadside\s*romeo\b/i,
  /\bkalari\s*kids\b/i,
  /\bsheikh\s*chilli\b/i,
  /\bchor\s*police\b/i,
  /\blambuji\s*tingu\s*ji\b/i,
  /\bdeepa\s*(and|&)\s*anoop\b/i,
  /\bmira\s*royal\s*detective\b/i,
  /\bbhoot\s*bandhus\b/i,
  /\bkumbh\s*karan\b/i,
  /\bshiva\s*([–\-:]|season|cartoon|movie|vs|rudra|in\s+hindi)/i,
  /^shiva(\s*\(|$)/i,
  /\brudra\s*([–\-:]|boom|chik|magic|season|cartoon|movie|vs)/i,
  /\b3\s*bahadur\b/i,
  /\bcommander\s*safeguard\b/i,
  /\bmilkateer\b/i,
  /\bquaid\s*say\s*baatein\b/i,
  /\bjaan\s*cartoon\b/i,
  /\b(nickindiaofficial|sony\s*yay!?|^pogo$)\b/i,
];

export const FAKE_OR_NON_ANIME_PATTERNS = [
  /<[a-z][\s\S]*>/i, // raw HTML tags leaked into title
  /^top\s*\d+\s*upcoming/i,
  /\bexplained\s*:/i,
  /\bwatch\s*online\s*free\s*$/i,
  /^hindi\s*anime\s*movies\s*\|/i,
  /^play\s*all\s+tvf/i,
  /\bofficial\s*playlist\b/i,
  /\bnew\s*trailer\b/i,
  /\bteaser\s*pvs?\b/i,
  /\bnike\s*soccer\b/i,
  /\bcristiano\s*ronaldo\b/i,
  /\bziddi\s*ishq\b/i,
  /\bsquid\s*game\b/i,
  /^wednesday\b/i,
  /^red\s*one(\s*\(|$)/i,
  /^the\s*flash(\s*\(|$)/i,
  /^screamboat(\s*\(|$)/i,
  /^four\s*kids\s*and\s*it(\s*\(|$)/i,
  /^inside\s*the\s*mind\s*of\s*a\s*dog/i,
  /^black\s*barbie(\s*\(|$)/i,
  /^if(\s*\(|$)/i,
  /^troll(\s*\(|$)/i,
  /^a\s*minecraft\s*movie/i,
  /\bdragonball\s*evolution\b/i,
  /\bfullmetal\s*alchemist\s*the\s*revenge\s*of\s*scar\b/i,
  /^lovely\s*little\s*farm/i,
  /^super\s*pupz/i,
  /\bbig\s*boss\b|\bbigg\s*boss\b|\bkapil\s*sharma\b/i,
  /\ball\s*movies\s*list\b/i,
  /\bpage\s*not\s*found\b/i,
  /^arabic\s*cartoons/i,
  /\b(deutsch|en\s*français|russian\s*cartoons|chinese\s*cartoons|korean\s*cartoon)\b/i,
  /\b(feue?rwehrmann\s*sam|masha\s*et\s*michka)\b/i,
  /\bindian\s*anime\s*movie\b/i,
  /\bwatch\s*order\s*:/i,
  /^best\s+(telugu|tamil|hindi|anime)\b/i,
  /^\d+\s+anime\s+like\b/i,
  /\bseries\s+to\s+watch\b/i,
  /\bof\s+all\s+time\s*:/i,
  /\b(alias\s+rukmini|hello\s+kadhal|watch\s+online\s+hd\s+print\s+free\s+download)\b/i,
  /\b(concepto,\s*definici[oó]n|tipos\s+y\s+ejemplos|qu[eé]\s+es\s+un\s+paradigma)\b/i,
];

export const HENTAI_TITLE_PATTERNS = [
  /\bhentai\b/i,
  /(?:^|[\s([{\-])(?:18\+|21\+|\+18|\+21|r-?18|nsfw|xxx)(?:$|[\s)\]}\-:,!])/i,
  /🔞/,
  /\buncenss?ored\b/i,
  /\bunsensored\b/i,
  /\b(overflow|itadaki!?\s*seieki|bible\s*black|mankitsu\s*happening|master\s*piece\s*the\s*animation)\b/i,
  /\b(yoasobi\s*gurashi|adam.?s\s*sweet\s*agony|share\s*house.?s\s*secret\s*rule|taisho\s*era\s*contract\s*marriage)\b/i,
  /\b(nukitashi|akiba\s*girls|akibakei\s*kanojo|chuhai\s*lips|yowayowa\s*sensei)\b/i,
  /\b(redo\s*of\s*healer|kaifuku\s*jutsushi|world.?s?\s*end\s*harem|shuumatsu\s*no\s*harem)\b/i,
  /\b(harem\s*in\s*the\s*labyrinth|isekai\s*meikyuu\s*de\s*harem|immoral\s*guild|futoku\s*no\s*guild)\b/i,
  /\b(peter\s*grill|kiss\s*x\s*sis|yosuga\s*no\s*sora|high\s*school\s*dxd|testament\s*of\s*sister\s*new\s*devil|shinmai\s*maou)\b/i,
  /\b(interspecies\s*reviewers|ishuzoku\s*reviewers|super\s*hxeros|queen.?s\s*blade|gushing\s*over\s*magical\s*girls|mahou\s*shoujo\s*ni\s*akogarete)\b/i,
  /\b(mother\s*of\s*the\s*goddess.?s?\s*dormitory|megami-ryou|vermeil\s*in\s*gold|kinsou\s*no\s*vermeil|qwaser\s*of\s*stigmata|seikon\s*no\s*qwaser)\b/i,
  /\b(karde\s*to\s*suzu|kaede\s*to\s*suzu|lover\s*in\s*law|pretty\s*x\s*cation|hhh\s*triple|tamashii\s*insert|kimi\s*omou\s*koi|anehame)\b/i,
  /\b(himawari\s*wa\s*yoru\s*ni\s*saku|fucked\s*by\s*my\s*best\s*friend|kuro\s*gal\s*ni\s*natta|nursing\s*mother|mother.?s\s*warth)\b/i,
  /\b(maid-san\s*to\s*boin|aheboteochi|aneimo|square\s*sisters|tsuma\s*netori|ryoujoku\s*rinne|ochi\s*mono\s*rpg|ito\s*wo\s*yoru|harem\s*cult|succuba\s*mist)\b/i,
  /\b(kanjuku\s*body|saishuu\s*chikan|chikan\s*no\s*licence|kara\s*no\s*naka\s*no\s*kotori|kisaku\s*the\s*letch|300\s*en\s*no\s*otsukiai)\b/i,
  /\b(dokidoki\s*oyako|maid\s*ane|mamahaha|duchess\s*of\s*busty|rakuen\s*shinshoku|3ping\s*lovers|night\s*tail|rennyuu\s*tales|sei\s*yariman)\b/i,
  /\b(riginetta-san|isekai\s*onsen\s*paradise|gekka\s*bijin|inran\s*jubaku|ane\s*to\s*boin|angelium|nana\s*to\s*kaoru|tsf\s*monogatari|moto\s*yariman)\b/i,
  /\b(anal\s*sanctuary|inbaku\s*gakuen|school\s*of\s*bondage|discode:\s*ijou\s*seiai|houkago:\s*nureta\s*seifuku|megachu!|oppai\s*life|booby\s*life)\b/i,
  /\b(jewelry\s*the\s*animation|kagaku\s*na\s*yatsura|my\s*mother\s*the\s*animation|kowaremono\s*risa|otome\s*hime|amanee|netorarezuma|ookami-san\s*wa\s*taberaretai)\b/i,
  /\b(bikini\s*warrior|my\s*life\s*as\s*inukai|why\s*the\s*hell\s*are\s*you\s*here,\s*teacher|valkyrie\s*drive|chained\s*soldier|mato\s*seihei)\b/i,
  /\b(school\s*days|tales\s*of\s*wedding\s*rings|shimoneta|monster\s*musume|yuuna\s*and\s*the\s*haunted\s*hot\s*springs)\b/i,
];

// International & classic cartoons (non-Indian) so the Cartoon category is accurate & rich
export const INTERNATIONAL_CARTOON_PATTERNS = [
  /\bben\s*10\b/i,
  /\bben\s*ten\b/i,
  /\btom\s*(and|&)\s*jerry\b/i,
  /\boggy\b/i,
  /\bscooby[\s-]?doo\b/i,
  /\bspongebob\b/i,
  /\bphineas\s*(and|&)\s*ferb\b/i,
  /\bgravity\s*falls\b/i,
  /\badventure\s*time\b/i,
  /\bpowerpuff\s*girls\b/i,
  /\bcourage\s*the\s*cowardly\b/i,
  /\bdexter.?s\s*laboratory\b/i,
  /\bjohnny\s*bravo\b/i,
  /\bsamurai\s*jack\b/i,
  /\bteen\s*titans\b/i,
  /\bjustice\s*league\b/i,
  /\bbatman\b/i,
  /\bsuperman\b/i,
  /\bspider[\s-]?man\b/i,
  /\bavengers\b/i,
  /\biron\s*man\b/i,
  /\bx[\s-]?men\b/i,
  /\btransformers\b/i,
  /\bavatar\s*:?\s*the\s*last\s*airbender\b/i,
  /\blegend\s*of\s*korra\b/i,
  /\bwinx\s*club\b/i,
  /\bmiraculous\b/i,
  /\bpeppa\s*pig\b/i,
  /\bpaw\s*patrol\b/i,
  /\bbluey\b/i,
  /\bmasha\s*(and|&)\s*the\s*bear\b/i,
  /\bshaun\s*the\s*sheep\b/i,
  /\bzig\s*(&|and)\s*sharko\b/i,
  /\blarva\b/i,
  /\bgrizz(y|ly)\s*(and|&)\s*the\s*lemmings\b/i,
  /\bhorrid\s*henry\b/i,
  /\bmr\.?\s*bean\b/i,
  /\bpink\s*panther\b/i,
  /\blooney\s*tunes\b/i,
  /\bpopeye\b/i,
  /\bflintstones\b/i,
  /\bduck\s*tales\b/i,
  /\bmickey\s*mouse\b/i,
  /\bbarbie\b/i,
  /\bthe\s*simpsons\b/i,
  /\brick\s*(and|&)\s*morty\b/i,
  /\bfamily\s*guy\b/i,
  /\bsouth\s*park\b/i,
  /\bbojack\b/i,
  /^invincible\b/i,
  /^arcane\b/i,
  /\bregular\s*show\b/i,
  /\bwe\s*bare\s*bears\b/i,
  /\bgumball\b/i,
  /\bsteven\s*universe\b/i,
  /\bclarence\b/i,
  /\bgenerator\s*rex\b/i,
  /\bkung\s*fu\s*panda\b/i,
  /\bhow\s*to\s*train\s*your\s*dragon\b/i,
  /\bdragons\s*:/i,
  /\bboonie\s*bears\b/i,
  /\bupin\s*(&|and)?\s*ipin\b/i,
  /\bboboiboy\b/i,
  /\bmechamato\b/i,
  /\bthomas\s*(and|&)\s*friends\b/i,
  /\bwoody\s*woodpecker\b/i,
  /\bjackie\s*chan\s*adventures\b/i,
  /\bslugterra\b/i,
  /\bkick\s*buttowski\b/i,
  /\bkid\s*vs\.?\s*kat\b/i,
  /\bamerican\s*dragon\b/i,
  /\bkim\s*possible\b/i,
  /\bdanny\s*phantom\b/i,
  /\bjimmy\s*neutron\b/i,
  /\bfairly\s*odd\s*parents\b/i,
  /\bpenguins\s*of\s*madagascar\b/i,
  /\bgarfield\b/i,
  /\bteenage\s*mutant\s*ninja\s*turtles\b/i,
  /\btmnt\b/i,
  /\bsonic\s*(prime|boom|x)\b/i,
  /\bwallace\s*(and|&)\s*gromit\b/i,
  /\bhot\s*wheels\b/i,
  /\bboss\s*baby\b/i,
  /\btrolls\b/i,
  /\bstar\s*wars\s*:/i,
  /\bhe-man\b|\bshe-ra\b|\bvoltron\b/i,
  /\bdora\s*the\s*explorer\b/i,
  /\bstorybots\b|\bangry\s*birds\b|\bridey\s*jones\b|\bridley\s*jones\b/i,
  /\bcreature\s*cases\b|\bgreen\s*eggs\s*and\s*ham\b|\bsamurai\s*rabbit\b/i,
  /\bstar\s*trek\s*lower\s*decks\b|\bada\s*twist\b|\bdew\s*drop\s*diaries\b/i,
  /\bsupa\s*team\s*4\b|\bkitti\s*katz\b|\bprincess\s*power\b|\bdaniel\s*spellbound\b/i,
  /\bthe\s*legend\s*of\s*vox\s*machina\b|\bdogs\s*in\s*space\b|\bbig\s*tree\s*city\b/i,
  /\bfarzar\b|\bhuman\s*resources\b|\bsecond\s*best\s*hospital\b/i,
  /\bstranger\s*things.*85\b|\bolaf\s*presents\b|\bpaddle\s*pop\b/i,
  /\bfireman\s*sam\b|\bmy\s*little\s*pony\b|\bmonster\s*high\b|\bpolly\s*pocket\b/i,
  /\bdoraemon\b|\bshin[\s-]?chan\b|\bcrayon\s*shin\b|\bninja\s*hattori\b|\bperman\b|\bkiteretsu\b|\bkochikame\b|\bluckyman\b|\blucky\s*man\b|\bhagemaru\b|\bchibi\s*maruko\b|\bultra\s*b\b/i,
];

export function getBlockReason(item) {
  const nt = String(item.nt || item.title || "").trim();
  const en = String(item.en || "").trim();
  const sources = item.sources || [];

  // Protect legitimate Japanese anime titles that may have been mirrored on regional blogs
  const isProtectedAnime = /\b(doraemon|shin[\s-]?chan|pokemon|naruto|one\s*piece|dragon\s*ball|bleach|demon\s*slayer|jujutsu\s*kaisen|attack\s*on\s*titan|one\s*punch\s*man|death\s*note|my\s*hero\s*academia|hunter\s*x\s*hunter|detective\s*conan)\b/i.test(
    nt
  );

  // 1. Blocked Indian/rhyme-only sources (unless protected anime with real content)
  if (!isProtectedAnime) {
    if (sources.length > 0 && sources.every((s) => BLOCKED_SOURCE_NAMES.has(s.name))) {
      return "blocked-source";
    }
    if (item.sourceName && BLOCKED_SOURCE_NAMES.has(item.sourceName)) {
      return "blocked-source";
    }
  }

  // 2. Poems / nursery rhymes / kids moral lessons
  for (const re of POEM_TITLE_PATTERNS) {
    if (re.test(nt) || (en && re.test(en))) return "poem-rhyme";
  }

  // 3. Indian-made cartoons
  for (const re of INDIAN_CARTOON_PATTERNS) {
    if (re.test(nt) || (en && re.test(en))) return "indian-cartoon";
  }

  // 4. Fake / spam / live-action non-animated entries
  for (const re of FAKE_OR_NON_ANIME_PATTERNS) {
    if (re.test(nt) || (en && re.test(en))) return "fake-or-non-anime";
  }

  // 5. Hentai / 18+ / Rx / Uncensored adult anime
  const statuses = item.statuses || [];
  const genres = item.genres || [];
  if (
    /hentai/i.test(item.status || "") ||
    statuses.some((s) => /hentai/i.test(s)) ||
    /\brx\b|hentai/i.test(item.rating || "") ||
    genres.some((g) => /^(hentai|erotica)$/i.test(g))
  ) {
    return "hentai";
  }
  for (const re of HENTAI_TITLE_PATTERNS) {
    if (re.test(nt) || (en && re.test(en))) return "hentai";
  }

  return null;
}

export function classifyCategory(item) {
  const nt = String(item.nt || item.title || "");
  const en = String(item.en || "");
  const isMovie =
    item.status === "Movie" ||
    item.type === "MOVIE" ||
    (item.statuses || []).includes("Movie") ||
    (item.statuses || []).includes("Anime Movies");
  if (isMovie) return "MOVIE";
  if (
    item.type === "Cartoon" ||
    INTERNATIONAL_CARTOON_PATTERNS.some((re) => re.test(nt) || (en && re.test(en)))
  ) {
    return "Cartoon";
  }
  return "Hindi Dubbed Anime";
}
