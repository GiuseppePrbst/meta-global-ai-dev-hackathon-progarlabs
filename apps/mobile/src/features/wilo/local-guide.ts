import { bundledResponse, bundledTaxonIds } from '@/api/snapshot';
import { toParkProfile, toParkTrail } from '@/api/parks';
import { toConservation, toTaxon } from '@/api/taxa';
import type { ParkProfile, ParkTrail } from '@/domain/park';
import type { RegionalConservation, SourceRef, Taxon } from '@/domain/taxon';
import type { WiloReply, WiloSource } from '@/domain/wilo';
import { formatThousands, regionLabel, trailMeta, trailNote } from '@/features/atlas/park-facts';
import { conservationSummary } from '@/features/catalog/taxon';
import { t } from '@/i18n/es-CL';

// Wilo en el teléfono: responde sin red y sin modelo de lenguaje. Reconoce de qué se pregunta (especie y
// tema) y contesta con las frases de la ficha del atlas, tal como están, citando sus fuentes. Si la ficha
// no lo dice, lo reconoce: nunca completa con conocimiento general. Un modelo en línea puede
// reemplazarlo sin tocar la pantalla (ver ask-wilo.ts).

export type GuideAtlas = {
  taxa: Taxon[];
  conservation: Map<string, RegionalConservation>;
  park: ParkProfile;
  trails: ParkTrail[];
};

let bundled: GuideAtlas | undefined;

/** El atlas incluido en la app, convertido una sola vez. */
export function bundledAtlas(): GuideAtlas {
  const body = <T>(path: string) => bundledResponse(path) as T;
  bundled ??= {
    taxa: bundledTaxonIds.map((id) => toTaxon(body(`/taxa/${id}`))),
    conservation: new Map(bundledTaxonIds.map((id) => [id, toConservation(body(`/taxa/${id}/conservation`))])),
    park: toParkProfile(body('/parks/puyehue')),
    trails: body<Parameters<typeof toParkTrail>[0][]>('/parks/puyehue/trails?include_secondary=true').map(toParkTrail),
  };
  return bundled;
}

/** Minúsculas, sin tildes ni signos, con un espacio en cada borde para buscar palabras completas. */
export function normalize(text: string): string {
  const plain = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  return ` ${plain} `;
}

/** ¿Alguna palabra del texto normalizado empieza con una de estas raíces? */
const mentions = (text: string, stems: readonly string[]) => stems.some((stem) => text.includes(` ${stem}`));

// Partes que se pueden preguntar por separado. `ask` son raíces en la pregunta; `find`, en las frases de
// la ficha (que pueden usar otro término: «foliar», «cápsula»).
const PARTS = [
  { ask: ['hoja', 'foli', 'follaj'], find: ['hoja', 'foli', 'follaj'] },
  { ask: ['cortez', 'tronco'], find: ['cortez', 'tronco'] },
  { ask: ['flor'], find: ['flor'] },
  { ask: ['frut', 'semilla'], find: ['frut', 'fructif', 'capsula', 'drupa', 'semilla'] },
  { ask: ['pluma', 'pico', 'cola', 'ala ', 'alas ', 'pelaj', 'pelo', 'cresta', 'ojo'], find: ['pluma', 'pico', 'cola', 'ala ', 'alas ', 'pelaj', 'pelo', 'cresta', 'ojo'] },
  { ask: ['mide', 'altura', 'tamano', 'alto ', 'alta ', 'grande', 'crece hasta', 'peso', 'pesa'], find: ['m ', 'cm ', 'kg ', 'grande', 'pequen'] },
] as const;

const TOPICS = {
  /** Consumo y usos: Wilo nunca los responde, aunque una fuente los mencione. */
  consumption: ['comestib', 'comer', 'como se come', 'se come ', 'se puede comer', 'venen', 'toxic', 'medicin', 'infusion', 'remedio', 'cura ', 'curar', 'receta', 'te de '],
  opening: ['abiert', 'cerrad', 'horario', 'abre', 'cierra', 'entrada', 'precio', 'cuesta', 'reserva'],
  /** Sobre Wilo mismo. */
  self: ['quien eres', 'que puedes', 'que sabes', 'ayuda', 'hola', 'como te llamas', 'gracias'],
  weather: ['clima', 'tiempo hace', 'llueve', 'llover', 'pronostico', 'nieva'],
  compare: ['diferenc', 'distingu', 'confund', 'parecid', 'versus', ' vs '],
  recognize: ['reconoc', 'identific', 'como es ', 'como son ', 'caracteristic', 'rasgo', 'aspecto', 'forma ', 'color'],
  where: ['donde', 'encontr', 'habita', 'vive', 'crece', 'ambiente', 'lugar', 'puyehue', 'distribu', 'region', 'zona', 'chile', 'pais'],
  conservation: ['conserva', 'peligr', 'amenaz', 'extin', 'protegid', 'vulnerab', 'cuidar'],
  ecology: ['ecolog', 'aliment', 'come ', 'comen ', 'epoca', 'estacion', 'cuando', 'temporada', 'migra', 'reprodu', 'noche', 'nocturn', 'invierno', 'otono', 'primavera', 'verano'],
  name: ['nombre', 'cientific', 'familia', 'genero', 'llama', 'sinonim'],
  about: ['que es ', 'quien es ', 'cuentame', 'hablame', 'informacion', 'sobre ', 'dime', 'describ', 'descrip', 'dato'],
  trails: ['sendero', 'caminata', 'camino', 'trekking', 'excursion', 'recorrid', 'ruta'],
  park: ['parque', 'conaf', 'hectarea', 'superficie', 'acceso', 'llegar', 'llego', 'comuna', 'sector'],
} as const;

type Fact = { text: string; sources: WiloSource[] };

const toSources = (sources: SourceRef[]): WiloSource[] => sources.map(({ title, url }) => ({ title, url }));

const sentences = (text: string | null): string[] => text?.split(/(?<=[.;])\s+(?=[A-ZÁÉÍÓÚÑ])/).map((part) => part.trim()).filter(Boolean) ?? [];

/** Une en un párrafo las frases que existen. */
const joined = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' ');

/** Une fuentes de varios datos sin repetir la misma dirección. */
function mergeSources(facts: Fact[]): WiloSource[] {
  const byKey = new Map<string, WiloSource>();
  facts.forEach((fact) => fact.sources.forEach((source) => byKey.set(source.url ?? source.title, source)));
  return [...byKey.values()];
}

function reply(facts: Fact[], limitations: string[] = []): WiloReply {
  return {
    text: facts.map((fact) => fact.text).join('\n\n'),
    simulated: false,
    insufficientEvidence: false,
    limitations,
    sources: mergeSources(facts),
    correlationId: null,
  };
}

const abstain = (text: string, sources: WiloSource[] = []): WiloReply =>
  ({ text, simulated: false, insufficientEvidence: true, limitations: [], sources, correlationId: null });

/** Frases de la ficha que hablan de lo que se pregunta. */
function partFact(taxon: Taxon, find: readonly string[]): Fact | null {
  const { profile } = taxon;
  const known = [...profile.traits, ...sentences(profile.description), ...sentences(profile.ecology), ...sentences(profile.habitat)];
  const found = known.filter((sentence) => mentions(normalize(sentence), find));
  return found.length ? { text: t.guide.part(taxon.commonName, found.join(' ')), sources: toSources(profile.sources) } : null;
}

function traitsFact(taxon: Taxon): Fact | null {
  const { traits, sources } = taxon.profile;
  return traits.length ? { text: t.guide.traits(taxon.commonName, traits), sources: toSources(sources) } : null;
}

function whereFact(taxon: Taxon): Fact | null {
  const { habitat, distribution, sources } = taxon.profile;
  const inPark = taxon.puyehueStatus === 'not_assessed' ? null : t.detail.puyehueStatus[taxon.puyehueStatus];
  if (!habitat && !distribution) return null;
  return {
    text: joined([
      habitat && t.guide.habitat(taxon.commonName, habitat),
      distribution && t.guide.distribution(distribution),
      inPark,
      taxon.sensitivity === 'location_sensitive' ? t.guide.sensitiveLocation : null,
    ]),
    sources: [...toSources(sources), ...toSources(taxon.parkEvidence.map((evidence) => evidence.source))],
  };
}

function ecologyFact(taxon: Taxon): Fact | null {
  const { ecology, sources } = taxon.profile;
  return ecology ? { text: t.guide.ecology(taxon.commonName, ecology), sources: toSources(sources) } : null;
}

function conservationFact(taxon: Taxon, atlas: GuideAtlas): Fact | null {
  const status = atlas.conservation.get(taxon.id);
  if (!status) return null;
  const { title, url } = status.source;
  return { text: t.guide.conservation(taxon.commonName, conservationText(status)), sources: [{ title, url }] };
}

function conservationText(status: RegionalConservation): string {
  const summary = conservationSummary(status);
  switch (summary.kind) {
    case 'no_record': return t.detail.conservationNoRecord;
    case 'not_for_park': return t.detail.conservationNotForPark;
    case 'same': return t.detail.conservationSame(summary.category);
    case 'by_region':
      return [t.detail.conservationByRegion, ...summary.regions.map(({ region, category }) => t.guide.regionCategory(t.detail.region[region], category))].join(' ');
  }
}

function nameFact(taxon: Taxon): Fact {
  return {
    text: t.guide.name(taxon.commonName, taxon.scientificName, taxon.classification.family),
    sources: [{ title: taxon.taxonomy.checklist, url: null }],
  };
}

function aboutFact(taxon: Taxon): Fact | null {
  const { description, sources } = taxon.profile;
  return description ? { text: t.guide.about(taxon.commonName, description), sources: toSources(sources) } : null;
}

const atlasSources = (sources: ParkProfile['sources']): WiloSource[] =>
  sources.map(({ title, url }) => ({ title: title ?? t.parks.sourceUnnamed, url }));

function parkFact(park: ParkProfile): Fact {
  return {
    text: joined([
      t.guide.park(park.name, regionLabel(park.regions), park.areaHa === null ? null : formatThousands(park.areaHa)),
      park.accessText,
    ]),
    sources: atlasSources(park.sources),
  };
}

function trailFact(trail: ParkTrail): Fact {
  return {
    text: joined([t.guide.trail(trail.name, trailMeta(trail).metaA11y, trailNote(trail)), ...trail.conditions, t.guide.trailWarning]),
    sources: atlasSources(trail.sources),
  };
}

function trailsFact(trails: ParkTrail[]): Fact {
  return {
    text: joined([t.guide.trails(trails.map((trail) => trail.name)), t.guide.trailWarning]),
    sources: atlasSources(trails.flatMap((trail) => trail.sources)),
  };
}

/** Taxones nombrados en la pregunta, por nombre común o científico. Gana el nombre más largo: «coigüe de Magallanes» no es también «coigüe». */
export function taxaNamed(question: string, taxa: Taxon[]): Taxon[] {
  let rest = normalize(question);
  const names = taxa
    .flatMap((taxon) => [...taxon.commonNames, taxon.scientificName].map((name) => ({ taxon, name: normalize(name).trim() })))
    .sort((a, b) => b.name.length - a.name.length);
  const found: { taxon: Taxon; at: number }[] = [];
  for (const { taxon, name } of names) {
    // Admite el plural simple: «ulmos», «coigües».
    const match = new RegExp(` ${name}(s|es)?(?= )`).exec(rest);
    if (!match) continue;
    rest = rest.replace(match[0], ' '.repeat(match[0].length));
    if (!found.some((known) => known.taxon.id === taxon.id)) found.push({ taxon, at: match.index });
  }
  return found.sort((a, b) => a.at - b.at).map(({ taxon }) => taxon);
}

function trailNamed(question: string, trails: ParkTrail[]): ParkTrail | undefined {
  const text = normalize(question);
  return trails.find((trail) => text.includes(normalize(trail.name)));
}

/** Responde una pregunta. `focus` es la especie de la que trata la conversación, si hay una. */
export function answerLocally(question: string, focusId: string | null, atlas: GuideAtlas = bundledAtlas()): WiloReply {
  const text = normalize(question);
  const asks = (topic: keyof typeof TOPICS) => mentions(text, TOPICS[topic]);
  const named = taxaNamed(question, atlas.taxa);
  const taxon = named[0] ?? atlas.taxa.find((candidate) => candidate.id === focusId);

  if (asks('consumption')) return abstain(t.guide.consumption);
  if (asks('weather')) return abstain(t.guide.notInAtlas);

  if (asks('self') && !named.length) return reply([{ text: t.guide.self, sources: [] }]);

  // Senderos y parque: solo si no se nombra una especie.
  if (!named.length) {
    const parkSources = atlasSources(atlas.park.sources);
    const trail = trailNamed(question, atlas.trails);
    if (asks('opening')) return abstain(t.guide.opening, parkSources);
    if (trail) return reply([trailFact(trail)], trail.limitations);
    if (asks('trails')) return reply([trailsFact(atlas.trails)]);
    if (asks('park')) return reply([parkFact(atlas.park)], atlas.park.limitations);
  }
  if (!taxon) return abstain(t.guide.unknown);

  if (asks('compare') || named.length > 1) {
    const other = named.length > 1 ? named[1] : named[0] && named[0].id !== focusId
      ? atlas.taxa.find((candidate) => candidate.id === focusId) : undefined;
    const facts = [traitsFact(taxon), other ? traitsFact(other) : null].filter((fact): fact is Fact => fact !== null);
    if (facts.length) return reply(facts, taxon.profile.limitations);
  }

  const parts = PARTS.filter((part) => mentions(text, part.ask));
  const facts: (Fact | null)[] = parts.map((part) => partFact(taxon, part.find));
  // Una parte por la que se preguntó y la ficha no describe se dice; no se reemplaza por otra cosa.
  if (parts.length && facts.every((fact) => fact === null)) {
    return abstain(t.guide.missingPart(taxon.commonName, taxon.profile.traits), toSources(taxon.profile.sources));
  }
  if (!parts.length && asks('recognize')) facts.push(traitsFact(taxon));
  if (asks('conservation')) facts.push(conservationFact(taxon, atlas));
  if (asks('name')) facts.push(nameFact(taxon));
  if (!parts.length && asks('ecology')) facts.push(ecologyFact(taxon));
  if (!parts.length && asks('where')) facts.push(whereFact(taxon));

  const matched = parts.length > 0 || asks('recognize') || asks('conservation') || asks('name') || asks('ecology') || asks('where');
  if (!matched && (named.length > 0 || asks('about'))) facts.push(aboutFact(taxon) ?? traitsFact(taxon));

  const found = facts.filter((fact): fact is Fact => fact !== null);
  if (found.length) return reply(found, taxon.profile.limitations);
  return abstain(matched || asks('about') ? t.guide.missing(taxon.commonName) : t.guide.notUnderstood(taxon.commonName));
}

const SUGGESTIONS = ['recognize', 'leaf', 'bark', 'where', 'season', 'conservation'] as const;
const MAX_SUGGESTIONS = 4;

export type SuggestedQuestion = { id: string; label: string };

/** Preguntas para empezar: solo las que la ficha de esa especie puede responder. */
export function suggestedQuestions(taxonId: string, atlas: GuideAtlas = bundledAtlas()): SuggestedQuestion[] {
  return SUGGESTIONS
    .map((id) => ({ id, label: t.guide.questions[id] }))
    .filter(({ label }) => !answerLocally(label, taxonId, atlas).insufficientEvidence)
    .slice(0, MAX_SUGGESTIONS);
}
