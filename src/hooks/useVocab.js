import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadState, parseImportPayload, saveState } from '../lib/storage'
import { getDueWords, isLearned, reviewWord } from '../lib/srs'
import {
  createWord,
  getLocalDateKey,
  getPreviousLocalDateKey,
} from '../lib/utils'

export function useVocab() {
  const [state, setState] = useState(() => loadState())

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', state.settings.theme === 'dark')
    root.style.colorScheme = state.settings.theme
  }, [state.settings.theme])

  const updateSettings = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }))
  }, [])

  const addWord = useCallback((fields) => {
    const word = createWord(fields)
    setState((prev) => ({ ...prev, words: [word, ...prev.words] }))
    return word
  }, [])

  const updateWord = useCallback((id, fields) => {
    setState((prev) => ({
      ...prev,
      words: prev.words.map((word) =>
        word.id === id
          ? {
              ...word,
              term: fields.term.trim(),
              translation: fields.translation.trim(),
              transcription: fields.transcription?.trim() ?? '',
              example: fields.example?.trim() ?? '',
              tags: fields.tags,
            }
          : word,
      ),
    }))
  }, [])

  const deleteWord = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      words: prev.words.filter((word) => word.id !== id),
    }))
  }, [])

  const review = useCallback((id, known) => {
    setState((prev) => ({
      ...prev,
      words: prev.words.map((word) =>
        word.id === id ? reviewWord(word, known) : word,
      ),
    }))
  }, [])

  const completeQuiz = useCallback(() => {
    const now = new Date()
    const today = getLocalDateKey(now)
    const yesterday = getPreviousLocalDateKey(now)
    setState((prev) => ({
      ...prev,
      completedQuizzes: prev.completedQuizzes + 1,
      dailyQuizProgress: {
        date: today,
        count:
          (prev.dailyQuizProgress?.date === today ? prev.dailyQuizProgress.count : 0) + 1,
      },
      quizStreak:
        prev.lastQuizDate === today
          ? Math.max(1, prev.quizStreak)
          : prev.lastQuizDate === yesterday
            ? prev.quizStreak + 1
            : 1,
      lastQuizDate: today,
    }))
  }, [])

  const importData = useCallback((raw) => {
    const parsed = parseImportPayload(raw)
    setState((prev) => ({
      ...prev,
      words: parsed.words ?? prev.words,
      settings: parsed.settings
        ? { ...prev.settings, ...parsed.settings }
        : prev.settings,
      completedQuizzes: parsed.completedQuizzes ?? prev.completedQuizzes,
      dailyQuizProgress: parsed.dailyQuizProgress ?? prev.dailyQuizProgress,
      quizStreak: parsed.quizStreakProvided ? parsed.quizStreak : prev.quizStreak,
      lastQuizDate: parsed.quizStreakProvided ? parsed.lastQuizDate : prev.lastQuizDate,
    }))
    return {
      wordsImported: parsed.words !== null,
      wordCount: parsed.words?.length ?? 0,
      settingsImported: parsed.settings !== null,
    }
  }, [])

  const exportData = useCallback(() => state, [state])
  const today = getLocalDateKey()
  const yesterday = getPreviousLocalDateKey()

  const stats = useMemo(() => {
    const total = state.words.length
    const due = getDueWords(state.words).length
    const learned = state.words.filter(isLearned).length
    const quizzesToday =
      state.dailyQuizProgress?.date === today ? state.dailyQuizProgress.count : 0
    const quizStreak =
      state.lastQuizDate === today || state.lastQuizDate === yesterday
        ? state.quizStreak
        : 0
    return {
      total,
      due,
      learned,
      completedQuizzes: state.completedQuizzes,
      quizzesToday,
      quizDailyGoal: state.settings.quizDailyGoal,
      quizStreak,
    }
  }, [
    state.words,
    state.completedQuizzes,
    state.dailyQuizProgress,
    state.settings.quizDailyGoal,
    state.quizStreak,
    state.lastQuizDate,
    today,
    yesterday,
  ])

  return {
    words: state.words,
    settings: state.settings,
    stats,
    updateSettings,
    addWord,
    updateWord,
    deleteWord,
    review,
    completeQuiz,
    importData,
    exportData,
  }
}
