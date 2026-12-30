import { describe, expect, it } from '@jest/globals';

import { answerLocally, bundledAtlas, suggestedQuestions, taxaNamed } from '@/features/wilo/local-guide';

// Contra el atlas incluido en la app: así una ficha nueva que rompa una respuesta se nota aquí.

const COIGUE = 'nothofagus-dombeyi';
const ULMO = 'eucryphia-cordifolia';
const ask = (question: string, focus: string | null = COIGUE) => answerLocally(question, focus);

describe('responde con la ficha y cita sus fuentes', () => {
  it('una parte del árbol', () => {
    const reply = ask('¿Cómo son las hojas?');
    expect(reply).toMatchObject({ insufficientEvidence: false, simulated: false });
    expect(reply.text).toContain('Hoja simple con disposición alterna');
    expect(reply.sources.length).toBeGreaterThan(0);
  });

  it('dónde crece, con su presencia en el parque', () => {
    const reply = ask('¿Dónde lo puedo encontrar?', ULMO);
    expect(reply.text).toContain('Regiones del Biobío');
    expect(reply.text).toContain('Presencia documentada en el parque');
  });

  it('cuándo florece', () => {
    expect(ask('cuando florece?', ULMO).text).toContain('entre enero y marzo');
  });

  it('conservación, sin confundir «sin registro» con «no amenazada»', () => {
    const reply = ask('¿Está en peligro de extinción?');
    expect(reply.text).toContain('no significa que no esté amenazada');
    expect(reply.sources[0].title).toContain('RCE');
  });

  it('una especie nombrada en la pregunta gana a la de la conversación', () => {
    expect(ask('¿Y el puma dónde vive?').text).toContain('desierto');
  });

  it('no da ubicaciones precisas de especies sensibles', () => {
    expect(ask('¿Dónde veo una güiña?').text).toContain('No doy ubicaciones más precisas');
  });

  it('compara dos especies', () => {
    const { text } = ask('¿En qué se diferencia de la lenga?');
    expect(text).toContain('Lenga');
    expect(text).toContain('romboidal');
  });

  it('senderos y parque', () => {
    expect(ask('¿Qué senderos hay?', null).text).toContain('Salto del Pudú');
    expect(ask('¿Cuánto mide el sendero Salto del Pudú?', null).text).toContain('2,6 kilómetros');
    expect(ask('¿Cómo llego al parque?', null).text).toContain('Ruta Internacional 215-CH');
  });
});

describe('se abstiene cuando no hay evidencia', () => {
  it.each([
    ['una parte que la ficha no describe', '¿Cómo es su corteza?', COIGUE],
    ['consumo', '¿Se puede comer el digüeñe?', null],
    ['consumo con «venenoso»', '¿Es venenosa la seta?', null],
    ['apertura del parque', '¿Está abierto el parque hoy?', null],
    ['el clima', '¿Va a llover mañana en Puyehue?', null],
    ['algo que no entiende', '¿Quién ganó el partido?', COIGUE],
    ['sin especie', '¿Cómo son sus hojas?', null],
  ])('%s', (_name, question, focus) => {
    expect(ask(question, focus).insufficientEvidence).toBe(true);
  });

  it('dice lo que falta sin inventarlo', () => {
    const { text } = ask('¿De qué color es la corteza?');
    expect(text).toContain('no dice nada sobre eso');
  });
});

describe('taxaNamed', () => {
  const { taxa } = bundledAtlas();
  const names = (question: string) => taxaNamed(question, taxa).map((taxon) => taxon.id);

  it('distingue el coigüe del coigüe de Magallanes', () => {
    expect(names('¿Y el coigüe de Magallanes?')).toEqual(['nothofagus-betuloides']);
    expect(names('¿Y el coigüe?')).toEqual([COIGUE]);
  });

  it('acepta plurales, mayúsculas, falta de tildes y nombres científicos', () => {
    expect(names('los ULMOS')).toEqual([ULMO]);
    expect(names('manio')).toEqual(['podocarpus-nubigenus']);
    expect(names('Nothofagus pumilio')).toEqual(['nothofagus-pumilio']);
  });

  it('no encuentra nombres dentro de otras palabras', () => {
    expect(names('el tepache de la setas')).not.toContain('laureliopsis-philippiana');
  });
});

describe('suggestedQuestions', () => {
  it('cada especie del atlas con rasgos ofrece preguntas, y todas tienen respuesta', () => {
    const { taxa } = bundledAtlas();
    for (const taxon of taxa.filter(({ profile }) => profile.traits.length)) {
      const questions = suggestedQuestions(taxon.id);
      expect(questions.length).toBeGreaterThanOrEqual(2);
      questions.forEach(({ label }) => expect(ask(label, taxon.id).insufficientEvidence).toBe(false));
    }
  });
});
