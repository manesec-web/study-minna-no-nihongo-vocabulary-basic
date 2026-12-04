// Pure helpers that turn a reader entry into the data `audio.play` needs.
// The target id is stable for the run (item index + sentence index), so the
// transient playing/downloading state can attach to the right element across
// the paging window.
export function wordAudioTarget(slot) {
  return {
    target: `word:${slot.at}`,
    lesson: slot.entry.lesson,
    text: slot.entry.displayWord,
    reading: slot.entry.japanese,
  }
}

export function sentenceAudioTarget(slot, sentence, index) {
  return {
    target: `sentence:${slot.at}:${index}`,
    lesson: slot.entry.lesson,
    text: sentence?.japanese ?? '',
    reading: '',
  }
}

export function audioState(states, target) {
  return states?.[target] ?? null
}
