import type { ExercisePlugin, LanguagePack } from '../types';
import { clozeBoxPlugin } from './ClozeBox';
import { composePlugin } from './Compose';
import { dialoguePlugin } from './Dialogue';
import { gapWritePlugin } from './GapWrite';
import { listenChoosePlugin } from './ListenChoose';
import { matchPairsPlugin } from './MatchPairs';
import { multipleChoicePlugin } from './MultipleChoice';
import { readingPlugin } from './Reading';
import { soundPairPlugin } from './SoundPair';
import { speakRecordPlugin } from './SpeakRecord';
import { translateWritePlugin } from './TranslateWrite';
import { wordOrderPlugin } from './WordOrder';

export const CORE_PLUGINS: ExercisePlugin<any>[] = [
  multipleChoicePlugin,
  listenChoosePlugin,
  soundPairPlugin,
  translateWritePlugin,
  wordOrderPlugin,
  matchPairsPlugin,
  dialoguePlugin,
  readingPlugin,
  composePlugin,
  gapWritePlugin,
  clozeBoxPlugin,
  speakRecordPlugin,
];

const core = new Map(CORE_PLUGINS.map((p) => [p.type, p]));

/** el motor solo conoce `type`: busca primero en el idioma, luego en el núcleo */
export function getPlugin(type: string, lang: LanguagePack): ExercisePlugin<any> | undefined {
  return lang.exercises?.find((p) => p.type === type) ?? core.get(type);
}
