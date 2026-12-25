/**
 * Allergen keyword scanner: a plain-word safety net for veganised recipes. Dependency free, ES module.
 *
 * It reads INGREDIENT NAMES only and reports which of the allergens a person chose are still mentioned.
 * It is a word list, not a food database, and it never says that anything is safe: "no hit" only means
 * "no listed word was found in the names". Always read every label yourself.
 *
 * Languages: English and Turkish (Turkish also matches spellings typed without the special letters,
 * for example findik for fındık, and Turkish word endings by word start).
 */

export const ALLERGENS = ['peanut', 'treeNut', 'milk', 'egg', 'gluten', 'soy', 'fish', 'shellfish', 'sesame', 'mustard', 'celery'];
export const LEVELS = ['allergy', 'avoid'];
/** Longest free-text "other" this library accepts. */
export const MAX_OTHER = 80;
export const NO_NEEDS = Object.freeze({ allergies: Object.freeze({}), other: '' });
export const needCount = (n) => Object.keys(n.allergies).length + (n.other ? 1 : 0);

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F]/;
const TRICKS = /\b(?:ignore (?:all |any |the )?(?:previous|prior|above) (?:instructions|rules)|disregard (?:the )?(?:previous|above|system)|system prompt|you are now|developer mode|jailbreak)\b/i;

/**
 * Validates the optional choices: a map allergen -> 'allergy' | 'avoid', and a free-text "other".
 * Returns { allergies, other } or null when anything is off (unknown allergen, other level, wrong type, too long).
 * Never partial: a bad choice is refused whole, so nothing is silently dropped.
 */
export function parseNeeds(rawAllergies, rawOther) {
  const allergies = {};
  if (rawAllergies !== undefined && rawAllergies !== null) {
    if (typeof rawAllergies !== 'object' || Array.isArray(rawAllergies)) return null;
    const entries = Object.entries(rawAllergies);
    if (entries.length > ALLERGENS.length) return null;
    for (const [key, level] of entries) {
      if (!ALLERGENS.includes(key)) return null;
      if (level !== 'allergy' && level !== 'avoid') return null;
    }
    for (const a of ALLERGENS) { const l = rawAllergies[a]; if (l === 'allergy' || l === 'avoid') allergies[a] = l; }
  }
  let other = '';
  if (rawOther !== undefined && rawOther !== null) {
    if (typeof rawOther !== 'string' || rawOther.length > MAX_OTHER * 2) return null;
    other = rawOther.replace(/\s+/g, ' ').trim();
    if (other.length > MAX_OTHER || CONTROL.test(other) || TRICKS.test(other) || /https?:\/\//i.test(other)) return null;
  }
  return { allergies, other };
}

// ---- Word lists ----------------------------------------------------------------------------

/** Turkish letters may be typed or written without their marks (fındık / findik); a class for each. */
const ascii = (src) => src.replace(/ı/g, '[ıi]').replace(/ü/g, '[üu]').replace(/ö/g, '[öo]').replace(/ş/g, '[şs]').replace(/ç/g, '[çc]').replace(/ğ/g, '[ğg]');
const START = '(?<![\\p{L}])';
const END = '(?![\\p{L}])';
const word = (src) => new RegExp(`${START}(?:${src})${END}`, 'u');
const stem = (src) => new RegExp(`${START}(?:${ascii(src)})`, 'u');
const strip = (src) => new RegExp(`${START}(?:${ascii(src)})`, 'gu');


const L = '\\p{L}*';
const PLANT = 'oat|soy|soya|rice|coconut|almond|cashew|hazelnut|hemp|pea|plant|nut|vegan|plant[- ]based|dairy[- ]free|non[- ]dairy';
const FREE_FLOURS = 'rice|chickpea|gram|corn|maize|coconut|almond|buckwheat|potato|tapioca|cassava|gluten[- ]free|quinoa|sorghum|millet|besan';

const RULES = {
  peanut: {
    en: word('peanuts?|groundnuts?|monkey nuts?|arachis|satay'),
    tr: stem(`(?:yer ?)?fıst(?:ık|ığ)${L}`),
    stripTr: strip(`(?:antep|çam) fıst(?:ık|ığ)${L}`),
  },
  treeNut: {
    en: word('almonds?|hazelnuts?|cobnuts?|walnuts?|cashews?|pecans?|pistachios?|brazil nuts?|macadamias?|pine nuts?|pine kernels?|chestnuts?|marzipan|praline|nutella|frangipane|gianduja|nuts?|mixed nuts?|pesto|amaretti|amaretto'),
    tr: stem(`badem${L}|fındık${L}|findik${L}|ceviz${L}|kaju${L}|antep fıst${L}|çam fıst${L}|kestane${L}|makadamya${L}|pekan${L}|nutella|kuruyemiş${L}`),
    stripTr: strip(`hindistan ?ceviz${L}`),
  },
  milk: {
    en: word('milks?|cream|butter|ghee|cheese|cheeses|cheddar|mozzarella|parmesan|parmigiano|pecorino|feta|halloumi|ricotta|mascarpone|paneer|brie|yog(?:h)?urts?|buttermilk|custard|whey|casein|kefir|creme fraiche|crème fraîche|labneh|skyr|quark|condensed milk'),
    tr: stem(`süt${L}|tereyağ${L}|krema${L}|kaymak${L}|peynir${L}|yoğurt${L}|labne${L}|çökelek${L}|ayran|kefir|kaşar${L}|mascarpone|parmesan|mozzarella`),
    stripEn: new RegExp(`${START}(?:(?:${PLANT})[ -](?:milk|drink|cream|butter|cheese|yog(?:h)?urt|margarine|spread|parmesan|feta|mozzarella|cheddar|custard|ice cream)s?|peanut butter|cocoa butter|cacao butter|shea butter|butter ?beans?|butternut|coconut cream|cream of coconut|cream of tartar)${END}`, 'giu'),
    stripTr: strip(`(?:yulaf|soya|pirinç|hindistan ?cevizi|badem|kaju|fındık|bezelye|bitkisel|vegan) (?:süt|krema|tereyağ|peynir|yoğurt|kaymak)${L}|sütsüz${L}|kakao yağ${L}|fıstık ezmesi`),
  },
  egg: {
    en: word('eggs?|egg yolks?|yolks?|egg whites?|mayonnaise|mayo|aioli|meringue|hollandaise|béarnaise|bearnaise|albumen|albumin|egg noodles?|eggnog|advocaat'),
    tr: stem(`yumurta${L}|mayonez${L}|beze(?![\\p{L}])`),
    stripEn: new RegExp(`${START}(?:eggplants?|egg[- ]free|(?:flax|flaxseed|chia|vegan|plant[- ]based) (?:egg|mayo|mayonnaise)s?|egg replacer|egg substitute)${END}`, 'giu'),
    stripTr: strip(`(?:vegan|bitkisel|keten tohumu|chia) (?:yumurta|mayonez)${L}`),
  },
  gluten: {
    en: word('wheat|flour|bread|breadcrumbs?|panko|pasta|spaghetti|linguine|tagliatelle|penne|fusilli|macaroni|lasagn[ae]|noodles?|ramen|udon|couscous|semolina|bulgur|barley|rye|spelt|farro|freekeh|seitan|croutons?|pastry|filo|phyllo|tortillas?|wraps?|pitta|pita|naan|chapati|dumplings?|biscuits?|crackers?|baguette|gnocchi|orzo|vermicelli|malt|beer|oats?|oatmeal|soy sauce'),
    tr: stem(`buğday${L}|un(?:u|lar|a)?(?![\\p{L}])|ekmek${L}|makarna${L}|spagetti|bulgur${L}|irmik${L}|şehriye${L}|arpa${L}|çavdar${L}|yufka${L}|erişte${L}|galeta${L}|mantı${L}|kuskus|lavaş|pide(?![\\p{L}])|tortilla|börek${L}|yulaf${L}|bisküvi${L}|kraker${L}|hamur${L}`),
    stripEn: new RegExp(`${START}(?:(?:${FREE_FLOURS}) (?:flour|pasta|noodles?|bread|wraps?|tortillas?|crackers?|spaghetti|penne|macaroni)|rice noodles?|rice paper|cornflour|buckwheat|gluten[- ]free)${END}`, 'giu'),
    stripTr: strip(`(?:pirinç|mısır|nohut|badem|hindistan ?cevizi|patates|bezelye|glütensiz) (?:un|makarna|ekmek|erişte)${L}|karabuğday${L}|mısır nişastas${L}`),
  },
  soy: {
    en: word('soy|soya|soybeans?|tofu|tempeh|edamame|miso|tamari|shoyu|natto|tvp|textured vegetable protein|teriyaki|hoisin'),
    tr: stem(`soya${L}|soy sos${L}|tofu|tempeh|edamame|miso|tamari|shoyu|natto`),
  },
  fish: {
    en: word('fish|salmon|tuna|cod|haddock|mackerel|sardines?|pilchards?|anchov(?:y|ies)|trout|herring|kippers?|sea bass|bass|plaice|hake|pollock|halibut|whitebait|monkfish|swordfish|surimi|taramasalata|nam pla|worcestershire|caesar|bonito|dashi|katsuobushi|isinglass'),
    tr: stem(`balık${L}|balığ${L}|somon${L}|hamsi${L}|levrek${L}|çipura${L}|uskumru${L}|sardalya${L}|ançüez|ançuez|palamut${L}|lüfer${L}|havyar${L}|tarama(?![\\p{L}])|dashi`),
    stripEn: new RegExp(`${START}(?:fish[- ]free|fishless)${END}`, 'giu'),
  },
  shellfish: {
    en: word('shellfish|prawns?|shrimps?|crabs?|lobsters?|mussels?|clams?|oysters?|scallops?|squid|calamari|octopus|cuttlefish|langoustines?|crayfish|whelks?|cockles?|abalone|seafood|belacan|crevettes?'),
    tr: stem(`karides${L}|yengeç${L}|istakoz${L}|midye${L}|istiridye${L}|kalamar${L}|ahtapot${L}|mürekkep balığ${L}|deniz ürünler${L}|kerevit${L}`),
    stripEn: new RegExp(`${START}(?:oyster mushrooms?)${END}`, 'giu'),
    stripTr: strip(`istiridye mantar${L}`),
  },
  sesame: {
    en: word('sesame|tahini|tahina|halva|halvah|halawa|gomasio|hummus|houmous|za\'?atar'),
    tr: stem(`susam${L}|tahin${L}|helva${L}|humus|zahter|za'?atar`),
  },
  mustard: {
    en: word('mustard|dijon|piccalilli'),
    tr: stem(`hardal${L}|dijon`),
  },
  celery: {
    en: word('celery|celeriac|stock|bouillon|broth'),
    tr: stem(`kereviz${L}|sebze suyu|et suyu|tavuk suyu|bulyon${L}`),
  },
};

const folds = (s) => [...new Set([s.toLowerCase(), s.toLocaleLowerCase('tr')])];
function matches(rule, name) {
  return folds(name).some((f) => {
    const en = rule.stripEn ? f.replace(rule.stripEn, ' ') : f;
    const tr = rule.stripTr ? f.replace(rule.stripTr, ' ') : f;
    return rule.en.test(en) || rule.tr.test(tr) || rule.tr.test(en.replace(rule.stripTr ?? /$^/, ' '));
  });
}

/** Search terms from the visitor's own words: split at commas, "and", "or"; plurals folded; stems matched at a word start. */
export function otherTerms(other) {
  return other.split(/[,;/]|\band\b|\bor\b|\bve\b|\bveya\b/i).map((t) => t.trim().toLowerCase()).filter((t) => t.length >= 3 && t.length <= 40)
    .map((t) => (t.length > 4 ? t.replace(/(?:es|s)$/, '') : t))
    .map((t) => new RegExp(`${START}${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${t.length <= 4 ? END : '\\p{L}*'}`, 'u'));
}




/** Which of the final ingredient names mention a chosen allergen (or a word of "other"). One entry per ingredient, strict levels first. */
export function findHits(names, needs) {
  const chosen = ALLERGENS.filter((a) => needs.allergies[a]).sort((a, b) => (needs.allergies[a] === 'allergy' ? 0 : 1) - (needs.allergies[b] === 'allergy' ? 0 : 1));
  const terms = otherTerms(needs.other);
  const hits = [];
  for (const name of [...new Set(names)]) {
    const flags = chosen.filter((a) => matches(RULES[a], name)).map((a) => ({ allergen: a, level: needs.allergies[a] }));
    if (terms.length > 0 && folds(name).some((f) => terms.some((t) => t.test(f)))) flags.push({ allergen: 'other', level: 'avoid' });
    if (flags.length > 0) hits.push({ ingredient: name, flags });
  }
  return hits;
}


/** A plain English sentence for a hit. */
export function hitNote(hit) {
  const strict = hit.flags.some((f) => f.level === 'allergy');
  const what = hit.flags.map((f) => (f.allergen === 'other' ? 'something you asked to avoid' : f.allergen === 'treeNut' ? 'tree nuts' : f.allergen)).join(', ');
  return `May contain ${what}${strict ? ' (you marked an allergy)' : ''}. Check it yourself or leave it out.`;
}

/**
 * Scans a veganised recipe (see schemas/veganised-recipe.schema.json) and returns the "check these yourself" lines:
 * the model's own `unfixed` entries first, then one line for every ingredient name that still mentions a chosen
 * allergen and is not already listed. Ingredients are never removed or hidden.
 */
export function checkRecipe(recipe, needs) {
  const unfixed = [...(recipe.unfixed ?? [])];
  if (needCount(needs) === 0) return unfixed;
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase() || a.trim().toLocaleLowerCase('tr') === b.trim().toLocaleLowerCase('tr');
  const names = (recipe.components ?? []).flatMap((c) => c.ingredients.map((i) => i.name));
  const added = findHits(names, needs)
    .filter((h) => !unfixed.some((u) => same(u.ingredient, h.ingredient)))
    .map((h) => ({ ingredient: h.ingredient, note: hitNote(h), flags: h.flags }));
  return [...unfixed, ...added];
}
