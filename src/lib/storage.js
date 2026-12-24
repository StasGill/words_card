import { getLocalDateKey } from './utils'
import initialVocabulary from '../assets/vocab-words-2026-12-24.json'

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
  quizStreak: 0,
  lastQuizDate: null,
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00`)
  return !Number.isNaN(date.getTime()) && getLocalDateKey(date) === value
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
        words: initialVocabulary.words.map(normalizeWord).filter(Boolean),
        settings: { ...DEFAULT_SETTINGS },
        dailyQuizProgress: normalizeDailyQuizProgress(null),
        vocabularyInitialized: true,
      }
    }

    const parsed = JSON.parse(raw)
    const storedWords = Array.isArray(parsed?.words)
      ? parsed.words.map(normalizeWord).filter(Boolean)
      : null
    const shouldSeedVocabulary =
      parsed?.vocabularyInitialized !== true && (!storedWords || storedWords.length === 0)
    const words = shouldSeedVocabulary
      ? initialVocabulary.words.map(normalizeWord).filter(Boolean)
      : storedWords ?? []
    const settings = normalizeSettings(parsed?.settings)

    const completedQuizzes =
      Number.isSafeInteger(parsed?.completedQuizzes) && parsed.completedQuizzes >= 0
        ? parsed.completedQuizzes
        : 0
    const lastQuizDate = isValidDateKey(parsed?.lastQuizDate)
      ? parsed.lastQuizDate
      : null
    const quizStreak =
      lastQuizDate && Number.isSafeInteger(parsed?.quizStreak) && parsed.quizStreak >= 0
        ? parsed.quizStreak
        : 0

    return {
      words,
      settings,
      completedQuizzes,
      dailyQuizProgress: normalizeDailyQuizProgress(parsed?.dailyQuizProgress),
      quizStreak,
      lastQuizDate,
      vocabularyInitialized: true,
    }
  } catch {
    return {
      ...DEFAULT_STATE,
      words: initialVocabulary.words.map(normalizeWord).filter(Boolean),
      settings: { ...DEFAULT_SETTINGS },
      dailyQuizProgress: normalizeDailyQuizProgress(null),
      vocabularyInitialized: true,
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
    quizStreak: state.quizStreak ?? 0,
    lastQuizDate: state.lastQuizDate ?? null,
    vocabularyInitialized: true,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

export function parseImportPayload(raw) {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!isObject(parsed)) {
    throw new Error('Неверный формат JSON-файла')
  }

  const hasWords = Object.prototype.hasOwnProperty.call(parsed, 'words')
  const hasSettings = Object.prototype.hasOwnProperty.call(parsed, 'settings')
  if (!hasWords && !hasSettings) {
    throw new Error('В JSON-файле не найдены слова или настройки')
  }
  if (hasWords && !Array.isArray(parsed.words)) {
    throw new Error('Неверный формат файла: words должен быть массивом')
  }
  if (hasSettings && !isObject(parsed.settings)) {
    throw new Error('Неверный формат файла: settings должен быть объектом')
  }

  const words = hasWords ? parsed.words.map(normalizeWord).filter(Boolean) : null
  const settings = isObject(parsed.settings) ? normalizeSettings(parsed.settings) : null
  const completedQuizzes =
    Number.isSafeInteger(parsed.completedQuizzes) && parsed.completedQuizzes >= 0
      ? parsed.completedQuizzes
      : null
  const dailyQuizProgress =
    parsed.dailyQuizProgress === undefined
      ? null
      : normalizeDailyQuizProgress(parsed.dailyQuizProgress)
  const quizStreakProvided =
    Object.prototype.hasOwnProperty.call(parsed, 'quizStreak') &&
    Object.prototype.hasOwnProperty.call(parsed, 'lastQuizDate')
  const lastQuizDate = isValidDateKey(parsed.lastQuizDate) ? parsed.lastQuizDate : null
  const quizStreak =
    quizStreakProvided &&
    Number.isSafeInteger(parsed.quizStreak) &&
    parsed.quizStreak >= 0
      ? parsed.quizStreak
      : quizStreakProvided
        ? 0
        : null

  return {
    words,
    settings,
    completedQuizzes,
    dailyQuizProgress,
    quizStreak,
    lastQuizDate,
    quizStreakProvided,
  }
}
