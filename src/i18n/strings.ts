/**
 * Modo inmersión: textos de la interfaz en el idioma que estudias.
 * La clave es el texto en español; `{n}` se reemplaza por un número.
 * Chino: [caracteres, pinyin].
 */
export interface Translation {
  zh?: [string, string];
  de?: string;
  pt?: string;
}

export const STRINGS: Record<string, Translation> = {
  // barra principal y biblioteca
  Hoy: { zh: ['今天', 'jīntiān'], de: 'Heute', pt: 'Hoje' },
  Ruta: { zh: ['路线', 'lùxiàn'], de: 'Lernpfad', pt: 'Trilha' },
  Repasar: { zh: ['复习', 'fùxí'], de: 'Wiederholen', pt: 'Revisar' },
  Biblioteca: { zh: ['资料', 'zīliào'], de: 'Bibliothek', pt: 'Biblioteca' },
  Perfil: { zh: ['我的', 'wǒ de'], de: 'Profil', pt: 'Perfil' },
  Palabras: { zh: ['词语', 'cíyǔ'], de: 'Wörter', pt: 'Palavras' },
  Guías: { zh: ['指南', 'zhǐnán'], de: 'Leitfäden', pt: 'Guias' },
  Lecturas: { zh: ['阅读', 'yuèdú'], de: 'Lesetexte', pt: 'Leituras' },
  Caracteres: { zh: ['汉字', 'Hànzì'], de: 'Schriftzeichen', pt: 'Caracteres' },

  // Hoy
  'Buenos días': { zh: ['早上好', 'zǎoshang hǎo'], de: 'Guten Morgen', pt: 'Bom dia' },
  'Buenas tardes': { zh: ['下午好', 'xiàwǔ hǎo'], de: 'Guten Tag', pt: 'Boa tarde' },
  'Buenas noches': { zh: ['晚上好', 'wǎnshang hǎo'], de: 'Guten Abend', pt: 'Boa noite' },
  'Meta de hoy': { zh: ['今天的目标', 'jīntiān de mùbiāo'], de: 'Tagesziel', pt: 'Meta de hoje' },
  lecciones: { zh: ['课', 'kè'], de: 'Lektionen', pt: 'lições' },
  lección: { zh: ['课', 'kè'], de: 'Lektion', pt: 'lição' },
  'Repaso al día.': { zh: ['复习完了。', 'fùxí wán le.'], de: 'Wiederholung erledigt.', pt: 'Revisão em dia.' },
  'Meta cumplida. Lo que sumes ahora es extra.': {
    zh: ['目标完成了！再学就是额外的。', 'mùbiāo wánchéng le! zài xué jiù shì éwài de.'],
    de: 'Ziel erreicht. Alles Weitere ist ein Bonus.',
    pt: 'Meta cumprida. O que você fizer agora é extra.',
  },
  'Y {n} tarjetas por repasar.': {
    zh: ['还有{n}张卡片要复习。', 'hái yǒu {n} zhāng kǎpiàn yào fùxí.'],
    de: 'Und {n} Karten zum Wiederholen.',
    pt: 'E {n} cartões para revisar.',
  },
  Nivel: { zh: ['等级', 'děngjí'], de: 'Stufe', pt: 'Nível' },
  // aviso de carga de estudio
  'Hoy ya sumaste {n} palabras nuevas': {
    zh: ['今天你已经学了{n}个新词', 'jīntiān nǐ yǐjīng xuéle {n} gè xīn cí'],
    de: 'Heute hast du schon {n} neue Wörter gelernt',
    pt: 'Hoje você já aprendeu {n} palavras novas',
  },
  'Tienes {n} repasos atrasados': {
    zh: ['你有{n}张卡片该复习了', 'nǐ yǒu {n} zhāng kǎpiàn gāi fùxí le'],
    de: 'Du hast {n} überfällige Wiederholungen',
    pt: 'Você tem {n} revisões atrasadas',
  },
  'Para que se queden, te rinde más repasar o seguir con gramática, escucha o lectura, que no traen palabras nuevas. Puedes seguir igual.':
    {
      zh: [
        '想记得牢，现在最好先复习，或者上语法、听力、阅读课，这些课没有新词。你也可以继续学。',
        'xiǎng jì de láo, xiànzài zuì hǎo xiān fùxí, huòzhě shàng yǔfǎ, tīnglì, yuèdú kè, zhèxiē kè méiyǒu xīn cí. Nǐ yě kěyǐ jìxù xué.',
      ],
      de: 'Damit sie hängen bleiben, wiederhole jetzt oder mach mit Grammatik, Hören oder Lesen weiter: Dort kommen keine neuen Wörter dazu. Du kannst aber auch weitermachen.',
      pt: 'Para fixar, vale mais revisar ou seguir com gramática, escuta ou leitura, que não trazem palavras novas. Você pode continuar mesmo assim.',
    },
  'Ir al repaso': { zh: ['去复习', 'qù fùxí'], de: 'Zur Wiederholung', pt: 'Ir para a revisão' },
  'Continuar la ruta': { zh: ['继续学习', 'jìxù xuéxí'], de: 'Weiterlernen', pt: 'Continuar a trilha' },
  'Empezar la primera lección': {
    zh: ['开始第一课', 'kāishǐ dì yī kè'],
    de: 'Erste Lektion starten',
    pt: 'Começar a primeira lição',
  },
  'Repasar {n} tarjetas': {
    zh: ['复习{n}张卡片', 'fùxí {n} zhāng kǎpiàn'],
    de: '{n} Karten wiederholen',
    pt: 'Revisar {n} cartões',
  },
  'Práctica libre': { zh: ['自由练习', 'zìyóu liànxí'], de: 'Freies Üben', pt: 'Prática livre' },
  'Siguiente lección': { zh: ['下一课', 'xià yí kè'], de: 'Nächste Lektion', pt: 'Próxima lição' },
  'Repasos al día': { zh: ['复习完了', 'fùxí wán le'], de: 'Alles wiederholt', pt: 'Revisões em dia' },
  '{n} por repasar': { zh: ['{n}张要复习', '{n} zhāng yào fùxí'], de: '{n} zum Wiederholen', pt: '{n} para revisar' },
  'Práctica rápida': { zh: ['快速练习', 'kuàisù liànxí'], de: 'Schnelles Üben', pt: 'Prática rápida' },
  'Ejercicios con lo que ya sabes': {
    zh: ['用学过的词练习', 'yòng xuéguo de cí liànxí'],
    de: 'Übungen mit dem, was du schon kannst',
    pt: 'Exercícios com o que você já sabe',
  },
  '+{n} XP hoy': { zh: ['今天 +{n} XP', 'jīntiān +{n} XP'], de: '+{n} XP heute', pt: '+{n} XP hoje' },
  'Meta cumplida {a} de {b} días': {
    zh: ['{b}天里完成了{a}天目标', '{b} tiān lǐ wánchéngle {a} tiān mùbiāo'],
    de: 'Ziel an {a} von {b} Tagen erreicht',
    pt: 'Meta cumprida {a} de {b} dias',
  },
  'quedan {n} días': { zh: ['还有{n}天', 'hái yǒu {n} tiān'], de: 'noch {n} Tage', pt: 'faltam {n} dias' },
  'Racha de meta': { zh: ['目标连续天数', 'mùbiāo liánxù tiānshù'], de: 'Ziel-Serie', pt: 'Sequência de metas' },

  // misiones y retos
  'Misiones de hoy': { zh: ['今日任务', 'jīnrì rènwu'], de: 'Heutige Missionen', pt: 'Missões de hoje' },
  'Reto semanal': { zh: ['每周挑战', 'měi zhōu tiǎozhàn'], de: 'Wochenziel', pt: 'Desafio semanal' },
  'Repasa 30 tarjetas': { zh: ['复习30张卡片', 'fùxí sānshí zhāng kǎpiàn'], de: 'Wiederhole 30 Karten', pt: 'Revise 30 cartões' },
  'Repasa 15 tarjetas de escucha': {
    zh: ['复习15张听力卡片', 'fùxí shíwǔ zhāng tīnglì kǎpiàn'],
    de: 'Wiederhole 15 Hörkarten',
    pt: 'Revise 15 cartões de escuta',
  },
  'Escribe 10 respuestas en el repaso': {
    zh: ['复习时写10个答案', "fùxí shí xiě shí ge dá'àn"],
    de: 'Schreibe 10 Antworten beim Wiederholen',
    pt: 'Escreva 10 respostas na revisão',
  },
  'Haz una lectura': { zh: ['做一篇阅读', 'zuò yì piān yuèdú'], de: 'Lies einen Text', pt: 'Faça uma leitura' },
  'Escribe 5 caracteres con el orden de trazos': { zh: ['按笔顺写5个汉字', 'àn bǐshùn xiě wǔ ge Hànzì'] },
  'Acierta en el entrenador de tonos 10 veces': { zh: ['声调练习答对10次', 'shēngdiào liànxí dáduì shí cì'] },
  'Refuerza tu punto débil': {
    zh: ['加强你的弱点', 'jiāqiáng nǐ de ruòdiǎn'],
    de: 'Stärke deine Schwachstelle',
    pt: 'Reforce seu ponto fraco',
  },
  'Termina una lección sin errores': {
    zh: ['一节课全对', 'yì jié kè quán duì'],
    de: 'Schließe eine Lektion ohne Fehler ab',
    pt: 'Termine uma lição sem erros',
  },
  'Haz una práctica rápida': {
    zh: ['做一次快速练习', 'zuò yí cì kuàisù liànxí'],
    de: 'Mach eine schnelle Übung',
    pt: 'Faça uma prática rápida',
  },

  // examen
  Examen: { zh: ['考试', 'kǎoshì'], de: 'Prüfung', pt: 'Exame' },
  Preparación: { zh: ['准备程度', 'zhǔnbèi chéngdù'], de: 'Vorbereitung', pt: 'Preparação' },
  'Hacer un simulacro': { zh: ['做一次模拟考试', 'zuò yí cì mónǐ kǎoshì'], de: 'Probeprüfung machen', pt: 'Fazer um simulado' },
  'Hacer otro simulacro': {
    zh: ['再做一次模拟考试', 'zài zuò yí cì mónǐ kǎoshì'],
    de: 'Noch eine Probeprüfung',
    pt: 'Fazer outro simulado',
  },

  // repaso y lecciones
  'Mostrar respuesta': { zh: ['显示答案', "xiǎnshì dá'àn"], de: 'Antwort zeigen', pt: 'Mostrar resposta' },
  'Otra vez': { zh: ['再来', 'zài lái'], de: 'Nochmal', pt: 'De novo' },
  Difícil: { zh: ['难', 'nán'], de: 'Schwer', pt: 'Difícil' },
  Bien: { zh: ['好', 'hǎo'], de: 'Gut', pt: 'Bom' },
  Fácil: { zh: ['容易', 'róngyì'], de: 'Einfach', pt: 'Fácil' },
  Comprobar: { zh: ['检查', 'jiǎnchá'], de: 'Prüfen', pt: 'Verificar' },
  Continuar: { zh: ['继续', 'jìxù'], de: 'Weiter', pt: 'Continuar' },
  Entendido: { zh: ['明白了', 'míngbai le'], de: 'Verstanden', pt: 'Entendi' },
  Saltar: { zh: ['跳过', 'tiàoguò'], de: 'Überspringen', pt: 'Pular' },
  '¡Bien hecho!': { zh: ['做得好！', 'zuò de hǎo!'], de: 'Gut gemacht!', pt: 'Muito bem!' },
  'Casi perfecto': { zh: ['差不多全对', 'chàbuduō quán duì'], de: 'Fast perfekt', pt: 'Quase perfeito' },
  'No es correcto': { zh: ['不对', 'bú duì'], de: 'Nicht richtig', pt: 'Não está certo' },

  // perfil
  Racha: { zh: ['连续天数', 'liánxù tiānshù'], de: 'Serie', pt: 'Sequência' },
  Logros: { zh: ['成就', 'chéngjiù'], de: 'Erfolge', pt: 'Conquistas' },
  Actividad: { zh: ['学习记录', 'xuéxí jìlù'], de: 'Aktivität', pt: 'Atividade' },
  'Álbum de caracteres': { zh: ['汉字收集册', 'Hànzì shōují cè'] },
  'Jefe de unidad': { zh: ['单元挑战', 'dānyuán tiǎozhàn'], de: 'Einheiten-Boss', pt: 'Chefe da unidade' },
};

const fill = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')) : s;

export interface Rendered {
  text: string;
  /** pinyin u otra ayuda de lectura */
  reading?: string;
  /** el texto en español (para la ayuda) */
  es: string;
  translated: boolean;
}

/** texto de la interfaz para `lang` (o en español si no hay traducción o la inmersión está apagada) */
export function render(k: string, lang: string | undefined, vars?: Record<string, string | number>): Rendered {
  const es = fill(k, vars);
  const t = lang ? STRINGS[k] : undefined;
  if (!t) return { text: es, es, translated: false };
  if (lang === 'zh' && t.zh) return { text: fill(t.zh[0], vars), reading: fill(t.zh[1], vars), es, translated: true };
  if (lang === 'de' && t.de) return { text: fill(t.de, vars), es, translated: true };
  if (lang === 'pt' && t.pt) return { text: fill(t.pt, vars), es, translated: true };
  return { text: es, es, translated: false };
}
