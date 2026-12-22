const STORAGE_KEY = 'vocabApp'

export const DEFAULT_SETTINGS = {
  theme: 'dark',
  cardDirection: 'term-to-translation',
}

export const DEFAULT_STATE = {
  words: [],
  settings: { ...DEFAULT_SETTINGS },
  completedQuizzes: 0,
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeWord(word) {
  if (!isObject(word)) return null
  const term = String(word.term ?? '').trim()
  const translation = String(word.translation ?? '').trim()
  if (!term || !translation) return null

  const tags = Array.isArray(word.tags)
    ? word.tags.map((tag) => String(tag).trim()).filter(Boolean)
    : []

  return {
    id: String(word.id || crypto.randomUUID()),
    term,
    translation,
    transcription: String(word.transcription ?? '').trim(),
    example: String(word.example ?? '').trim(),
    tags,
    createdAt: word.createdAt || new Date().toISOString(),
    lastReviewed: word.lastReviewed ?? null,
    nextReview: word.nextReview ?? null,
    interval: Number.isFinite(Number(word.interval)) ? Number(word.interval) : 1,
    easeFactor: Number.isFinite(Number(word.easeFactor))
      ? Number(word.easeFactor)
      : 2.5,
    repetitions: Number.isFinite(Number(word.repetitions))
      ? Number(word.repetitions)
      : 0,
    correctCount: Number.isFinite(Number(word.correctCount))
      ? Number(word.correctCount)
      : 0,
    incorrectCount: Number.isFinite(Number(word.incorrectCount))
      ? Number(word.incorrectCount)
      : 0,
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_STATE, settings: { ...DEFAULT_SETTINGS } }

    const parsed = JSON.parse(raw)
    const words = Array.isArray(parsed?.words)
      ? parsed.words.map(normalizeWord).filter(Boolean)
      : []
    const settings = {
      ...DEFAULT_SETTINGS,
      ...(isObject(parsed?.settings) ? parsed.settings : {}),
    }

    if (settings.theme !== 'light' && settings.theme !== 'dark') {
      settings.theme = DEFAULT_SETTINGS.theme
    }
    if (
      settings.cardDirection !== 'term-to-translation' &&
      settings.cardDirection !== 'translation-to-term'
    ) {
      settings.cardDirection = DEFAULT_SETTINGS.cardDirection
    }

    const completedQuizzes =
      Number.isSafeInteger(parsed?.completedQuizzes) && parsed.completedQuizzes >= 0
        ? parsed.completedQuizzes
        : 0

    return { words, settings, completedQuizzes }
  } catch {
    return { ...DEFAULT_STATE, settings: { ...DEFAULT_SETTINGS } }
  }
}

export function saveState(state) {
  const payload = {
    words: Array.isArray(state.words) ? state.words : [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(state.settings ?? {}),
    },
    completedQuizzes: state.completedQuizzes ?? 0,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

export function parseImportPayload(raw) {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!isObject(parsed) || !Array.isArray(parsed.words)) {
    throw new Error('Неверный формат файла: ожидается объект с массивом words')
  }

  const words = parsed.words.map(normalizeWord).filter(Boolean)
  const settings = isObject(parsed.settings)
    ? {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
      }
    : null
  const completedQuizzes =
    Number.isSafeInteger(parsed.completedQuizzes) && parsed.completedQuizzes >= 0
      ? parsed.completedQuizzes
      : null

  return { words, settings, completedQuizzes }
}
