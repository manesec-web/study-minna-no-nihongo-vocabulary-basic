import { inject } from 'vue'
import { NOOP_FX } from '../study/quiz/phaser/fx-api.js'

export const QUIZ_FX_KEY = 'quizFx'

// The effects API the play screen provides. Outside the play screen (server
// render, tests) it is a harmless no-op.
export function useQuizFx() {
  return inject(QUIZ_FX_KEY, NOOP_FX)
}
