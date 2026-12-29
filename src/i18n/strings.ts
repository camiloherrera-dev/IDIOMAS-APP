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
  // primer sello y «Tu semana»
  'Compartir mi semana': {
    zh: ['分享我的一周', 'fēnxiǎng wǒ de yì zhōu'],
    de: 'Meine Woche teilen',
    pt: 'Compartilhar minha semana',
    en: 'Share my week',
    fr: 'Partager ma semaine',
  },
  'Primeros sellos': {
    zh: ['第一枚印章', 'dì yī méi yìnzhāng'],
    de: 'Erste Siegel',
    pt: 'Primeiros selos',
    en: 'First seals',
    fr: 'Premiers sceaux',
  },
  'Tu primer sello': {
    zh: ['你的第一枚印章', 'nǐ de dì yī méi yìnzhāng'],
    de: 'Dein erstes Siegel',
    pt: 'Seu primeiro selo',
    en: 'Your first seal',
    fr: 'Ton premier sceau',
  },
  'Estampar mi primer sello': {
    zh: ['盖上我的第一枚印章', 'gài shàng wǒ de dì yī méi yìnzhāng'],
    de: 'Mein erstes Siegel setzen',
    pt: 'Carimbar meu primeiro selo',
    en: 'Stamp my first seal',
    fr: 'Apposer mon premier sceau',
  },
  'Toca para sellar': {
    zh: ['点一下盖章', 'diǎn yíxià gài zhāng'],
    de: 'Zum Siegeln tippen',
    pt: 'Toque para selar',
    en: 'Tap to stamp',
    fr: 'Touche pour sceller',
  },
  'Terminaste tu primera lección. Séllala.': {
    zh: ['你学完了第一课。盖个章吧。', 'nǐ xuéwán le dì yī kè. gài ge zhāng ba.'],
    de: 'Du hast deine erste Lektion geschafft. Drück dein Siegel auf.',
    pt: 'Você terminou sua primeira lição. Sele-a.',
    en: 'You finished your first lesson. Stamp it.',
    fr: 'Tu as fini ta première leçon. Scelle-la.',
  },
  'Es tuyo y queda en tu perfil. El siguiente llega al aprobar {nivel}: {sello}.': {
    zh: [
      '它是你的了，保存在你的主页。通过 {nivel} 后得到下一枚：{sello}。',
      'tā shì nǐ de le, bǎocún zài nǐ de zhǔyè. tōngguò {nivel} hòu dédào xià yì méi: {sello}.',
    ],
    de: 'Es gehört dir und bleibt in deinem Profil. Das nächste gibt es, wenn du {nivel} bestehst: {sello}.',
    pt: 'É seu e fica no seu perfil. O próximo vem quando você passar no {nivel}: {sello}.',
    en: 'It’s yours and stays in your profile. Pass {nivel} to earn the next one: {sello}.',
    fr: 'Il est à toi et reste dans ton profil. Le prochain arrive quand tu réussis {nivel} : {sello}.',
  },
  'Tu semana': { zh: ['你的一周', 'nǐ de yì zhōu'], de: 'Deine Woche', pt: 'Sua semana', en: 'Your week', fr: 'Ta semaine' },
  'Esta semana': { zh: ['这周', 'zhè zhōu'], de: 'Diese Woche', pt: 'Esta semana', en: 'This week', fr: 'Cette semaine' },
  'Semana pasada': {
    zh: ['上周', 'shàng zhōu'],
    de: 'Letzte Woche',
    pt: 'Semana passada',
    en: 'Last week',
    fr: 'Semaine dernière',
  },
  Cerrar: { zh: ['关闭', 'guānbì'], de: 'Schließen', pt: 'Fechar', en: 'Close', fr: 'Fermer' },
  Seguir: { zh: ['继续', 'jìxù'], de: 'Weiter', pt: 'Continuar', en: 'Continue', fr: 'Continuer' },
  'Empezar con 5 minutos': {
    zh: ['从五分钟开始', 'cóng wǔ fēnzhōng kāishǐ'],
    de: 'Mit 5 Minuten anfangen',
    pt: 'Começar com 5 minutos',
    en: 'Start with 5 minutes',
    fr: 'Commencer par 5 minutes',
  },
  '{n} de 7 días': {
    zh: ['七天学了 {n} 天', 'qī tiān xué le {n} tiān'],
    de: '{n} von 7 Tagen',
    pt: '{n} de 7 dias',
    en: '{n} of 7 days',
    fr: '{n} jours sur 7',
  },
  'Tu semana está por empezar. ¿Hacemos 5 minutos?': {
    zh: ['这一周刚开始。学五分钟？', 'zhè yì zhōu gāng kāishǐ. xué wǔ fēnzhōng?'],
    de: 'Deine Woche fängt gerade an. Wie wär’s mit 5 Minuten?',
    pt: 'Sua semana está começando. Vamos fazer 5 minutos?',
    en: 'Your week is just starting. How about 5 minutes?',
    fr: 'Ta semaine commence. On fait 5 minutes ?',
  },
  'Esta semana descansaste. ¿Empezamos con 5 minutos?': {
    zh: ['这周你休息了。从五分钟开始吧？', 'zhè zhōu nǐ xiūxi le. cóng wǔ fēnzhōng kāishǐ ba?'],
    de: 'Diese Woche hast du dich ausgeruht. Fangen wir mit 5 Minuten an?',
    pt: 'Esta semana você descansou. Começamos com 5 minutos?',
    en: 'You rested this week. Shall we start with 5 minutes?',
    fr: 'Cette semaine, tu t’es reposé. On commence par 5 minutes ?',
  },
  'Un día también cuenta. Ya diste el primer paso.': {
    zh: ['学一天也算数。你已经迈出第一步了。', 'xué yì tiān yě suànshù. nǐ yǐjīng màichū dì yī bù le.'],
    de: 'Auch ein Tag zählt. Der erste Schritt ist gemacht.',
    pt: 'Um dia também conta. Você já deu o primeiro passo.',
    en: 'One day counts too. You’ve taken the first step.',
    fr: 'Un jour, ça compte aussi. Le premier pas est fait.',
  },
  'Vas tomando ritmo.': {
    zh: ['你渐渐有节奏了。', 'nǐ jiànjiàn yǒu jiézòu le.'],
    de: 'Du kommst in den Rhythmus.',
    pt: 'Você está pegando o ritmo.',
    en: 'You’re finding your rhythm.',
    fr: 'Tu prends le rythme.',
  },
  'Buena semana. Se nota la constancia.': {
    zh: ['这周很不错，看得出你在坚持。', 'zhè zhōu hěn búcuò, kàn de chū nǐ zài jiānchí.'],
    de: 'Gute Woche. Man merkt, dass du dranbleibst.',
    pt: 'Boa semana. Dá para ver a constância.',
    en: 'Good week. Your consistency shows.',
    fr: 'Bonne semaine. Ta régularité se voit.',
  },
  'Los siete días. Semana completa.': {
    zh: ['七天都学了，圆满的一周。', 'qī tiān dōu xué le, yuánmǎn de yì zhōu.'],
    de: 'Alle sieben Tage. Eine volle Woche.',
    pt: 'Os sete dias. Semana completa.',
    en: 'All seven days. A full week.',
    fr: 'Les sept jours. Semaine complète.',
  },
  'con estudio': { zh: ['学习了', 'xuéxí le'], de: 'gelernt', pt: 'com estudo', en: 'studied', fr: 'étudié' },
  libre: { zh: ['没学习', 'méi xuéxí'], de: 'frei', pt: 'livre', en: 'day off', fr: 'libre' },
  minuto: { zh: ['分钟', 'fēnzhōng'], de: 'Minute', pt: 'minuto', en: 'minute', fr: 'minute' },
  minutos: { zh: ['分钟', 'fēnzhōng'], de: 'Minuten', pt: 'minutos', en: 'minutes', fr: 'minutes' },
  'palabra nueva': { zh: ['个生词', 'ge shēngcí'], de: 'neues Wort', pt: 'palavra nova', en: 'new word', fr: 'mot nouveau' },
  'palabras nuevas': {
    zh: ['个生词', 'ge shēngcí'],
    de: 'neue Wörter',
    pt: 'palavras novas',
    en: 'new words',
    fr: 'mots nouveaux',
  },
  repaso: { zh: ['次复习', 'cì fùxí'], de: 'Wiederholung', pt: 'revisão', en: 'review', fr: 'révision' },
  repasos: { zh: ['次复习', 'cì fùxí'], de: 'Wiederholungen', pt: 'revisões', en: 'reviews', fr: 'révisions' },
  'Tu mejor día: {dia}, {n} min': {
    zh: ['最好的一天：{dia}，{n} 分钟', 'zuì hǎo de yì tiān: {dia}, {n} fēnzhōng'],
    de: 'Dein bester Tag: {dia}, {n} Min.',
    pt: 'Seu melhor dia: {dia}, {n} min',
    en: 'Your best day: {dia}, {n} min',
    fr: 'Ton meilleur jour : {dia}, {n} min',
  },
  '{n} minutos más que la semana anterior': {
    zh: ['比上周多 {n} 分钟', 'bǐ shàng zhōu duō {n} fēnzhōng'],
    de: '{n} Minuten mehr als in der Woche davor',
    pt: '{n} minutos a mais que na semana anterior',
    en: '{n} more minutes than the week before',
    fr: '{n} minutes de plus que la semaine précédente',
  },
  'Un día más que la semana anterior': {
    zh: ['比上周多一天', 'bǐ shàng zhōu duō yì tiān'],
    de: 'Ein Tag mehr als in der Woche davor',
    pt: 'Um dia a mais que na semana anterior',
    en: 'One more day than the week before',
    fr: 'Un jour de plus que la semaine précédente',
  },
  '{n} días más que la semana anterior': {
    zh: ['比上周多 {n} 天', 'bǐ shàng zhōu duō {n} tiān'],
    de: '{n} Tage mehr als in der Woche davor',
    pt: '{n} dias a mais que na semana anterior',
    en: '{n} more days than the week before',
    fr: '{n} jours de plus que la semaine précédente',
  },
  'Meta para la próxima semana: {n} días': {
    zh: ['下周目标：{n} 天', 'xià zhōu mùbiāo: {n} tiān'],
    de: 'Ziel für nächste Woche: {n} Tage',
    pt: 'Meta para a próxima semana: {n} dias',
    en: 'Goal for next week: {n} days',
    fr: 'Objectif de la semaine prochaine : {n} jours',
  },
  'Lo que ganaste': {
    zh: ['你的收获', 'nǐ de shōuhuò'],
    de: 'Was du gewonnen hast',
    pt: 'O que você ganhou',
    en: 'What you earned',
    fr: 'Ce que tu as gagné',
  },
  'Por idioma': { zh: ['按语言', 'àn yǔyán'], de: 'Nach Sprache', pt: 'Por idioma', en: 'By language', fr: 'Par langue' },
  '1 día': { zh: ['1 天', 'yì tiān'], de: '1 Tag', pt: '1 dia', en: '1 day', fr: '1 jour' },
  '{n} días': { zh: ['{n} 天', '{n} tiān'], de: '{n} Tage', pt: '{n} dias', en: '{n} days', fr: '{n} jours' },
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
