// Reader-facing labels for the lesson-progress chart (no variable names).
const passed = v => v.lastWrong.length === 0;
const weak = v => v.attempted && (!passed(v) || Object.values(v.misses).some(n => n >= 2));

export const title = 'One lesson, from the learner’s side';

export function state(v) {
  if (!v.written) return v.done ? 'Planned lesson, marked complete' : 'Planned lesson (not written yet)';
  const quiz = !v.attempted ? 'quiz not taken' : weak(v) ? 'flagged ⚑ for review' : 'quiz passed';
  return (v.done ? 'Completed ✓, ' : 'Open, ') + quiz;
}

export function step(action, from, to) {
  if (action.endsWith('MarkComplete')) return 'you press Mark complete';
  if (action.endsWith('UndoComplete')) return 'you press undo';
  if (action.endsWith('TakeQuiz')) {
    return to.lastWrong.length === 0 ? 'quiz: all correct' : 'quiz: you miss a question';
  }
  return null;
}
