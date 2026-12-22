import { getLocalDateKey } from './utils'

const STORAGE_KEY = 'vocabApp'

export const DEFAULT_SETTINGS = {
  theme: 'dark',
  cardDirection: 'term-to-translation',
  quizDailyGoal: 3,
}

export const DEFAULT_STATE = {
  words: [],
  settings: { ...DEFAULT_SETTINGS },
  completedQuizzes: 0,
  dailyQuizProgress: null,
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeDailyQuizProgress(progress) {
  const today = getLocalDateKey()
  if (
    !isObject(progress) ||
    progress.date !== today ||
    !Number.isSafeInteger(progress.count) ||
    progress.count < 0
  ) {
    return { date: today, count: 0 }
  }
  return progress
}

function normalizeSettings(settings) {
  const normalized = {
    ...DEFAULT_SETTINGS,
    ...(isObject(settings) ? settings : {}),
  }

  if (normalized.theme !== 'light' && normalized.theme !== 'dark') {
    normalized.theme = DEFAULT_SETTINGS.theme
  }
  if (
    normalized.cardDirection !== 'term-to-translation' &&
    normalized.cardDirection !== 'translation-to-term'
  ) {
    normalized.cardDirection = DEFAULT_SETTINGS.cardDirection
  }

  const quizDailyGoal = Number(normalized.quizDailyGoal)
  normalized.quizDailyGoal =
    Number.isSafeInteger(quizDailyGoal) && quizDailyGoal >= 1 && quizDailyGoal <= 100
      ? quizDailyGoal
      : DEFAULT_SETTINGS.quizDailyGoal

  return normalized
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
    if (!raw) {
      return {
        ...DEFAULT_STATE,
        settings: { ...DEFAULT_SETTINGS },
        dailyQuizProgress: normalizeDailyQuizProgress(null),
      }
    }

    const parsed = JSON.parse(raw)
    const words = Array.isArray(parsed?.words)
      ? parsed.words.map(normalizeWord).filter(Boolean)
      : []
    const settings = normalizeSettings(parsed?.settings)

    const completedQuizzes =
      Number.isSafeInteger(parsed?.completedQuizzes) && parsed.completedQuizzes >= 0
        ? parsed.completedQuizzes
        : 0

    return {
      words,
      settings,
      completedQuizzes,
      dailyQuizProgress: normalizeDailyQuizProgress(parsed?.dailyQuizProgress),
    }
  } catch {
    return {
      ...DEFAULT_STATE,
      settings: { ...DEFAULT_SETTINGS },
      dailyQuizProgress: normalizeDailyQuizProgress(null),
    }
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
    dailyQuizProgress: normalizeDailyQuizProgress(state.dailyQuizProgress),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

export function parseImportPayload(raw) {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!isObject(parsed) || !Array.isArray(parsed.words)) {
    throw new Error('Неверный формат файла: ожидается объект с массивом words')
  }

  const words = parsed.words.map(normalizeWord).filter(Boolean)
  const settings = isObject(parsed.settings) ? normalizeSettings(parsed.settings) : null
  const completedQuizzes =
    Number.isSafeInteger(parsed.completedQuizzes) && parsed.completedQuizzes >= 0
      ? parsed.completedQuizzes
      : null
  const dailyQuizProgress =
    parsed.dailyQuizProgress === undefined
      ? null
      : normalizeDailyQuizProgress(parsed.dailyQuizProgress)

  return { words, settings, completedQuizzes, dailyQuizProgress }
}
