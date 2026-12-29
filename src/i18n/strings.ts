/**
 * Modo inmersión: textos de la interfaz en el idioma que estudias.
 * La clave es el texto en español; `{n}` se reemplaza por un número.
 * Chino: [caracteres, pinyin].
 */
import { MORE } from './more';

export interface Translation {
  zh?: [string, string];
  de?: string;
  pt?: string;
  en?: string;
  fr?: string;
}

export const STRINGS: Record<string, Translation> = {
  // barra principal y biblioteca
  Hoy: { zh: ['今天', 'jīntiān'], de: 'Heute', pt: 'Hoje', en: 'Today', fr: 'Aujourd’hui' },
  Ruta: { zh: ['路线', 'lùxiàn'], de: 'Lernpfad', pt: 'Trilha', en: 'Path', fr: 'Parcours' },
  Repasar: { zh: ['复习', 'fùxí'], de: 'Wiederholen', pt: 'Revisar', en: 'Review', fr: 'Réviser' },
  Biblioteca: { zh: ['资料', 'zīliào'], de: 'Bibliothek', pt: 'Biblioteca', en: 'Library', fr: 'Bibliothèque' },
  Perfil: { zh: ['我的', 'wǒ de'], de: 'Profil', pt: 'Perfil', en: 'Profile', fr: 'Profil' },
  Palabras: { zh: ['词语', 'cíyǔ'], de: 'Wörter', pt: 'Palavras', en: 'Words', fr: 'Mots' },
  Guías: { zh: ['指南', 'zhǐnán'], de: 'Leitfäden', pt: 'Guias', en: 'Guides', fr: 'Guides' },
  Lecturas: { zh: ['阅读', 'yuèdú'], de: 'Lesetexte', pt: 'Leituras', en: 'Readings', fr: 'Lectures' },
  Caracteres: { zh: ['汉字', 'Hànzì'], de: 'Schriftzeichen', pt: 'Caracteres', en: 'Characters', fr: 'Caractères' },

  // Hoy
  'Buenos días': { zh: ['早上好', 'zǎoshang hǎo'], de: 'Guten Morgen', pt: 'Bom dia', en: 'Good morning', fr: 'Bonjour' },
  'Buenas tardes': { zh: ['下午好', 'xiàwǔ hǎo'], de: 'Guten Tag', pt: 'Boa tarde', en: 'Good afternoon', fr: 'Bon après-midi' },
  'Buenas noches': { zh: ['晚上好', 'wǎnshang hǎo'], de: 'Guten Abend', pt: 'Boa noite', en: 'Good evening', fr: 'Bonsoir' },
  'Meta de hoy': {
    zh: ['今天的目标', 'jīntiān de mùbiāo'],
    de: 'Tagesziel',
    pt: 'Meta de hoje',
    en: 'Today’s goal',
    fr: 'Objectif du jour',
  },
  lecciones: { zh: ['课', 'kè'], de: 'Lektionen', pt: 'lições', en: 'lessons', fr: 'leçons' },
  lección: { zh: ['课', 'kè'], de: 'Lektion', pt: 'lição', en: 'lesson', fr: 'leçon' },
  'Repaso al día.': {
    zh: ['复习完了。', 'fùxí wán le.'],
    de: 'Wiederholung erledigt.',
    pt: 'Revisão em dia.',
    en: 'You’re all caught up on reviews.',
    fr: 'Révisions à jour.',
  },
  'Meta cumplida. Lo que sumes ahora es extra.': {
    zh: ['目标完成了！再学就是额外的。', 'mùbiāo wánchéng le! zài xué jiù shì éwài de.'],
    de: 'Ziel erreicht. Alles Weitere ist ein Bonus.',
    pt: 'Meta cumprida. O que você fizer agora é extra.',
    en: 'Goal reached. Anything you do now is a bonus.',
    fr: 'Objectif atteint. Tout ce que tu fais maintenant, c’est du bonus.',
  },
  'Y {n} tarjetas por repasar.': {
    zh: ['还有{n}张卡片要复习。', 'hái yǒu {n} zhāng kǎpiàn yào fùxí.'],
    de: 'Und {n} Karten zum Wiederholen.',
    pt: 'E {n} cartões para revisar.',
    en: 'And {n} cards to review.',
    fr: 'Et {n} cartes à réviser.',
  },
  Nivel: { zh: ['等级', 'děngjí'], de: 'Stufe', pt: 'Nível', en: 'Level', fr: 'Niveau' },
  // aviso de carga de estudio
  'Hoy ya sumaste {n} palabras nuevas': {
    zh: ['今天你已经学了{n}个新词', 'jīntiān nǐ yǐjīng xuéle {n} gè xīn cí'],
    de: 'Heute hast du schon {n} neue Wörter gelernt',
    pt: 'Hoje você já aprendeu {n} palavras novas',
    en: 'You’ve already learned {n} new words today',
    fr: 'Tu as déjà appris {n} mots nouveaux aujourd’hui',
  },
  'Tienes {n} repasos atrasados': {
    zh: ['你有{n}张卡片该复习了', 'nǐ yǒu {n} zhāng kǎpiàn gāi fùxí le'],
    de: 'Du hast {n} überfällige Wiederholungen',
    pt: 'Você tem {n} revisões atrasadas',
    en: 'You have {n} overdue reviews',
    fr: 'Tu as {n} révisions en retard',
  },
  'Para que se queden, te rinde más repasar o seguir con gramática, escucha o lectura, que no traen palabras nuevas. Puedes seguir igual.':
    {
      zh: [
        '想记得牢，现在最好先复习，或者上语法、听力、阅读课，这些课没有新词。你也可以继续学。',
        'xiǎng jì de láo, xiànzài zuì hǎo xiān fùxí, huòzhě shàng yǔfǎ, tīnglì, yuèdú kè, zhèxiē kè méiyǒu xīn cí. Nǐ yě kěyǐ jìxù xué.',
      ],
      de: 'Damit sie hängen bleiben, wiederhole jetzt oder mach mit Grammatik, Hören oder Lesen weiter: Dort kommen keine neuen Wörter dazu. Du kannst aber auch weitermachen.',
      pt: 'Para fixar, vale mais revisar ou seguir com gramática, escuta ou leitura, que não trazem palavras novas. Você pode continuar mesmo assim.',
      en: 'To make them stick, it’s better to review or move on to grammar, listening or reading, which don’t add new words. You can keep going anyway.',
      fr: 'Pour bien les retenir, mieux vaut réviser ou continuer avec la grammaire, l’écoute ou la lecture, qui n’ajoutent pas de mots nouveaux. Tu peux quand même continuer.',
    },
  'Ir al repaso': {
    zh: ['去复习', 'qù fùxí'],
    de: 'Zur Wiederholung',
    pt: 'Ir para a revisão',
    en: 'Go to review',
    fr: 'Aller aux révisions',
  },
  'Continuar la ruta': {
    zh: ['继续学习', 'jìxù xuéxí'],
    de: 'Weiterlernen',
    pt: 'Continuar a trilha',
    en: 'Continue your path',
    fr: 'Continuer le parcours',
  },
  'Empezar la primera lección': {
    zh: ['开始第一课', 'kāishǐ dì yī kè'],
    de: 'Erste Lektion starten',
    pt: 'Começar a primeira lição',
    en: 'Start the first lesson',
    fr: 'Commencer la première leçon',
  },
  'Repasar {n} tarjetas': {
    zh: ['复习{n}张卡片', 'fùxí {n} zhāng kǎpiàn'],
    de: '{n} Karten wiederholen',
    pt: 'Revisar {n} cartões',
    en: 'Review {n} cards',
    fr: 'Réviser {n} cartes',
  },
  'Práctica libre': {
    zh: ['自由练习', 'zìyóu liànxí'],
    de: 'Freies Üben',
    pt: 'Prática livre',
    en: 'Free practice',
    fr: 'Entraînement libre',
  },
  'Siguiente lección': {
    zh: ['下一课', 'xià yí kè'],
    de: 'Nächste Lektion',
    pt: 'Próxima lição',
    en: 'Next lesson',
    fr: 'Leçon suivante',
  },
  'Repasos al día': {
    zh: ['复习完了', 'fùxí wán le'],
    de: 'Alles wiederholt',
    pt: 'Revisões em dia',
    en: 'Reviews done',
    fr: 'Révisions à jour',
  },
  '{n} por repasar': {
    zh: ['{n}张要复习', '{n} zhāng yào fùxí'],
    de: '{n} zum Wiederholen',
    pt: '{n} para revisar',
    en: '{n} to review',
    fr: '{n} à réviser',
  },
  'Práctica rápida': {
    zh: ['快速练习', 'kuàisù liànxí'],
    de: 'Schnelles Üben',
    pt: 'Prática rápida',
    en: 'Quick practice',
    fr: 'Entraînement rapide',
  },
  'Ejercicios con lo que ya sabes': {
    zh: ['用学过的词练习', 'yòng xuéguo de cí liànxí'],
    de: 'Übungen mit dem, was du schon kannst',
    pt: 'Exercícios com o que você já sabe',
    en: 'Exercises with what you already know',
    fr: 'Exercices avec ce que tu sais déjà',
  },
  '+{n} XP hoy': {
    zh: ['今天 +{n} XP', 'jīntiān +{n} XP'],
    de: '+{n} XP heute',
    pt: '+{n} XP hoje',
    en: '+{n} XP today',
    fr: '+{n} XP aujourd’hui',
  },
  'Meta cumplida {a} de {b} días': {
    zh: ['{b}天里完成了{a}天目标', '{b} tiān lǐ wánchéngle {a} tiān mùbiāo'],
    de: 'Ziel an {a} von {b} Tagen erreicht',
    pt: 'Meta cumprida {a} de {b} dias',
    en: 'Goal reached on {a} of {b} days',
    fr: 'Objectif atteint {a} jours sur {b}',
  },
  'quedan {n} días': {
    zh: ['还有{n}天', 'hái yǒu {n} tiān'],
    de: 'noch {n} Tage',
    pt: 'faltam {n} dias',
    en: '{n} days left',
    fr: 'encore {n} jours',
  },
  'Racha de meta': {
    zh: ['目标连续天数', 'mùbiāo liánxù tiānshù'],
    de: 'Ziel-Serie',
    pt: 'Sequência de metas',
    en: 'Goal streak',
    fr: 'Série d’objectifs',
  },

  // misiones y retos
  'Misiones de hoy': {
    zh: ['今日任务', 'jīnrì rènwu'],
    de: 'Heutige Missionen',
    pt: 'Missões de hoje',
    en: 'Today’s missions',
    fr: 'Missions du jour',
  },
  'Reto semanal': {
    zh: ['每周挑战', 'měi zhōu tiǎozhàn'],
    de: 'Wochenziel',
    pt: 'Desafio semanal',
    en: 'Weekly challenge',
    fr: 'Défi de la semaine',
  },
  'Repasa 30 tarjetas': {
    zh: ['复习30张卡片', 'fùxí sānshí zhāng kǎpiàn'],
    de: 'Wiederhole 30 Karten',
    pt: 'Revise 30 cartões',
    en: 'Review 30 cards',
    fr: 'Révise 30 cartes',
  },
  'Repasa 15 tarjetas de escucha': {
    zh: ['复习15张听力卡片', 'fùxí shíwǔ zhāng tīnglì kǎpiàn'],
    de: 'Wiederhole 15 Hörkarten',
    pt: 'Revise 15 cartões de escuta',
    en: 'Review 15 listening cards',
    fr: 'Révise 15 cartes d’écoute',
  },
  'Escribe 10 respuestas en el repaso': {
    zh: ['复习时写10个答案', "fùxí shí xiě shí ge dá'àn"],
    de: 'Schreibe 10 Antworten beim Wiederholen',
    pt: 'Escreva 10 respostas na revisão',
    en: 'Type 10 answers in review',
    fr: 'Écris 10 réponses pendant les révisions',
  },
  'Haz una lectura': {
    zh: ['做一篇阅读', 'zuò yì piān yuèdú'],
    de: 'Lies einen Text',
    pt: 'Faça uma leitura',
    en: 'Do a reading',
    fr: 'Fais une lecture',
  },
  'Escribe 5 caracteres con el orden de trazos': { zh: ['按笔顺写5个汉字', 'àn bǐshùn xiě wǔ ge Hànzì'] },
  'Acierta en el entrenador de tonos 10 veces': { zh: ['声调练习答对10次', 'shēngdiào liànxí dáduì shí cì'] },
  'Refuerza tu punto débil': {
    zh: ['加强你的弱点', 'jiāqiáng nǐ de ruòdiǎn'],
    de: 'Stärke deine Schwachstelle',
    pt: 'Reforce seu ponto fraco',
    en: 'Work on your weak spot',
    fr: 'Travaille ton point faible',
  },
  'Termina una lección sin errores': {
    zh: ['一节课全对', 'yì jié kè quán duì'],
    de: 'Schließe eine Lektion ohne Fehler ab',
    pt: 'Termine uma lição sem erros',
    en: 'Finish a lesson without mistakes',
    fr: 'Termine une leçon sans erreur',
  },
  'Haz una práctica rápida': {
    zh: ['做一次快速练习', 'zuò yí cì kuàisù liànxí'],
    de: 'Mach eine schnelle Übung',
    pt: 'Faça uma prática rápida',
    en: 'Do a quick practice',
    fr: 'Fais un entraînement rapide',
  },

  // examen
  Examen: { zh: ['考试', 'kǎoshì'], de: 'Prüfung', pt: 'Exame', en: 'Exam', fr: 'Examen' },
  Preparación: { zh: ['准备程度', 'zhǔnbèi chéngdù'], de: 'Vorbereitung', pt: 'Preparação', en: 'Readiness', fr: 'Préparation' },
  'Hacer un simulacro': {
    zh: ['做一次模拟考试', 'zuò yí cì mónǐ kǎoshì'],
    de: 'Probeprüfung machen',
    pt: 'Fazer um simulado',
    en: 'Take a mock exam',
    fr: 'Faire un examen blanc',
  },
  'Hacer otro simulacro': {
    zh: ['再做一次模拟考试', 'zài zuò yí cì mónǐ kǎoshì'],
    de: 'Noch eine Probeprüfung',
    pt: 'Fazer outro simulado',
    en: 'Take another mock exam',
    fr: 'Refaire un examen blanc',
  },

  // repaso y lecciones
  'Mostrar respuesta': {
    zh: ['显示答案', "xiǎnshì dá'àn"],
    de: 'Antwort zeigen',
    pt: 'Mostrar resposta',
    en: 'Show answer',
    fr: 'Voir la réponse',
  },
  'Otra vez': { zh: ['再来', 'zài lái'], de: 'Nochmal', pt: 'De novo', en: 'Again', fr: 'À revoir' },
  Difícil: { zh: ['难', 'nán'], de: 'Schwer', pt: 'Difícil', en: 'Hard', fr: 'Difficile' },
  Bien: { zh: ['好', 'hǎo'], de: 'Gut', pt: 'Bom', en: 'Good', fr: 'Bien' },
  Fácil: { zh: ['容易', 'róngyì'], de: 'Einfach', pt: 'Fácil', en: 'Easy', fr: 'Facile' },
  Comprobar: { zh: ['检查', 'jiǎnchá'], de: 'Prüfen', pt: 'Verificar', en: 'Check', fr: 'Vérifier' },
  Continuar: { zh: ['继续', 'jìxù'], de: 'Weiter', pt: 'Continuar', en: 'Continue', fr: 'Continuer' },
  Entendido: { zh: ['明白了', 'míngbai le'], de: 'Verstanden', pt: 'Entendi', en: 'Got it', fr: 'Compris' },
  Saltar: { zh: ['跳过', 'tiàoguò'], de: 'Überspringen', pt: 'Pular', en: 'Skip', fr: 'Passer' },
  '¡Bien hecho!': { zh: ['做得好！', 'zuò de hǎo!'], de: 'Gut gemacht!', pt: 'Muito bem!', en: 'Well done!', fr: 'Bien joué !' },
  'Casi perfecto': {
    zh: ['差不多全对', 'chàbuduō quán duì'],
    de: 'Fast perfekt',
    pt: 'Quase perfeito',
    en: 'Almost perfect',
    fr: 'Presque parfait',
  },
  'No es correcto': {
    zh: ['不对', 'bú duì'],
    de: 'Nicht richtig',
    pt: 'Não está certo',
    en: 'Not quite right',
    fr: 'Ce n’est pas correct',
  },

  // perfil
  Racha: { zh: ['连续天数', 'liánxù tiānshù'], de: 'Serie', pt: 'Sequência', en: 'Streak', fr: 'Série' },
  Logros: { zh: ['成就', 'chéngjiù'], de: 'Erfolge', pt: 'Conquistas', en: 'Achievements', fr: 'Succès' },
  Actividad: { zh: ['学习记录', 'xuéxí jìlù'], de: 'Aktivität', pt: 'Atividade', en: 'Activity', fr: 'Activité' },
  'Álbum de caracteres': { zh: ['汉字收集册', 'Hànzì shōují cè'] },
  'Jefe de unidad': {
    zh: ['单元挑战', 'dānyuán tiǎozhàn'],
    de: 'Einheiten-Boss',
    pt: 'Chefe da unidade',
    en: 'Unit boss',
    fr: 'Boss de l’unité',
  },

  // también en pruebas y perfil
  'Ver rangos': {
    zh: ['查看等级', 'chákàn děngjí'],
    de: 'Ränge ansehen',
    pt: 'Ver patentes',
    en: 'See ranks',
    fr: 'Voir les rangs',
  },
  'Hacia {n}': {
    zh: ['下一级：{n}', 'xià yì jí: {n}'],
    de: 'Nächste Klasse: {n}',
    pt: 'Rumo a {n}',
    en: 'Next: {n}',
    fr: 'Prochaine classe : {n}',
  },
  'días de racha': {
    zh: ['连续天数', 'liánxù tiānshù'],
    de: 'Tage in Folge',
    pt: 'dias seguidos',
    en: 'days in a row',
    fr: 'jours de suite',
  },
  'día de racha': {
    zh: ['连续天数', 'liánxù tiānshù'],
    de: 'Tag in Folge',
    pt: 'dia seguido',
    en: 'day in a row',
    fr: 'jour de suite',
  },
  palabras: { zh: ['词语', 'cíyǔ'], de: 'Wörter', pt: 'palavras', en: 'words', fr: 'mots' },
  Ajustes: { zh: ['设置', 'shèzhì'], de: 'Einstellungen', pt: 'Ajustes', en: 'Settings', fr: 'Réglages' },
  Siguiente: { zh: ['下一题', 'xià yì tí'], de: 'Weiter', pt: 'Próxima', en: 'Next', fr: 'Suivant' },
  'Siguiente sello: {n}': {
    zh: ['下一枚印章：{n}', 'xià yì méi yìnzhāng: {n}'],
    de: 'Nächstes Siegel: {n}',
    pt: 'Próximo selo: {n}',
    en: 'Next seal: {n}',
    fr: 'Prochain sceau : {n}',
  },
  // compartir el sello
  Compartir: { zh: ['分享', 'fēnxiǎng'], de: 'Teilen', pt: 'Compartilhar', en: 'Share', fr: 'Partager' },
  'Compartir sello': {
    zh: ['分享印章', 'fēnxiǎng yìnzhāng'],
    de: 'Siegel teilen',
    pt: 'Compartilhar selo',
    en: 'Share seal',
    fr: 'Partager le sceau',
  },
  'Agregar mi nombre': {
    zh: ['加上我的名字', 'jiā shàng wǒ de míngzi'],
    de: 'Meinen Namen hinzufügen',
    pt: 'Adicionar meu nome',
    en: 'Add my name',
    fr: 'Ajouter mon nom',
  },
  'Guardar imagen': {
    zh: ['保存图片', 'bǎocún túpiàn'],
    de: 'Bild speichern',
    pt: 'Salvar imagem',
    en: 'Save image',
    fr: 'Enregistrer l’image',
  },
  'Preparando la imagen…': {
    zh: ['正在准备图片…', 'zhèngzài zhǔnbèi túpiàn…'],
    de: 'Bild wird vorbereitet…',
    pt: 'Preparando a imagem…',
    en: 'Preparing the image…',
    fr: 'Préparation de l’image…',
  },
  'Elige Instagram y luego «Historia».': {
    zh: ['选择 Instagram，然后选“快拍”。', 'xuǎnzé Instagram, ránhòu xuǎn “kuàipāi”.'],
    de: 'Wähle Instagram und dann „Story“.',
    pt: 'Escolha o Instagram e depois “Story”.',
    en: 'Choose Instagram, then “Story”.',
    fr: 'Choisis Instagram, puis « Story ».',
  },
  'La imagen se guardó. Súbela a tu historia desde la galería.': {
    zh: ['图片已保存。请从相册发到你的快拍。', 'túpiàn yǐ bǎocún. qǐng cóng xiàngcè fā dào nǐ de kuàipāi.'],
    de: 'Das Bild wurde gespeichert. Lade es aus der Galerie in deine Story hoch.',
    pt: 'A imagem foi salva. Publique no seu story pela galeria.',
    en: 'The image was saved. Add it to your story from your gallery.',
    fr: 'L’image est enregistrée. Ajoute-la à ta story depuis la galerie.',
  },
  'No se pudo crear la imagen. Inténtalo de nuevo.': {
    zh: ['图片没做好，请再试一次。', 'túpiàn méi zuò hǎo, qǐng zài shì yí cì.'],
    de: 'Das Bild konnte nicht erstellt werden. Versuch es noch einmal.',
    pt: 'Não foi possível criar a imagem. Tente de novo.',
    en: 'The image couldn’t be created. Try again.',
    fr: 'Impossible de créer l’image. Réessaie.',
  },
  'Tus sellos': { zh: ['我的印章', 'wǒ de yìnzhāng'], de: 'Deine Siegel', pt: 'Seus selos', en: 'Your seals', fr: 'Tes sceaux' },
};

for (const [es, zh, pinyin, de, pt, en, fr] of MORE) STRINGS[es] ??= { zh: [zh, pinyin], de, pt, en, fr };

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
  if (lang === 'en' && t.en) return { text: fill(t.en, vars), es, translated: true };
  if (lang === 'fr' && t.fr) return { text: fill(t.fr, vars), es, translated: true };
  return { text: es, es, translated: false };
}
