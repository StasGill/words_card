function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

export function isDue(word, now = new Date()) {
  if (!word.nextReview) return true
  return new Date(word.nextReview) <= now
}

export function getDueWords(words, now = new Date()) {
  return words.filter((word) => isDue(word, now))
}

export function compareForReview(a, b) {
  const aDue = isDue(a)
  const bDue = isDue(b)
  if (aDue !== bDue) return aDue ? -1 : 1

  const aTime = a.nextReview ? new Date(a.nextReview).getTime() : 0
  const bTime = b.nextReview ? new Date(b.nextReview).getTime() : 0
  if (aTime !== bTime) return aTime - bTime

  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
}

function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  next.setHours(8, 0, 0, 0)
  return next.toISOString()
}

/**
 * Simplified SM-2:
 * known = quality 4, unknown = quality 1
 */
export function reviewWord(word, known) {
  const now = new Date()
  let { interval, easeFactor, repetitions } = word

  if (known) {
    repetitions += 1
    if (repetitions === 1) interval = 1
    else if (repetitions === 2) interval = 6
    else interval = Math.max(1, Math.round(interval * easeFactor))

    easeFactor = Math.max(1.3, easeFactor + 0.1)
  } else {
    repetitions = 0
    interval = 1
    easeFactor = Math.max(1.3, easeFactor - 0.2)
  }

  return {
    ...word,
    interval,
    easeFactor: Number(easeFactor.toFixed(2)),
    repetitions,
    lastReviewed: now.toISOString(),
    nextReview: addDays(startOfToday(), interval),
    correctCount: word.correctCount + (known ? 1 : 0),
    incorrectCount: word.incorrectCount + (known ? 0 : 1),
  }
}

export function isLearned(word) {
  return word.correctCount > 0 || word.repetitions >= 2 || word.interval >= 6
}
