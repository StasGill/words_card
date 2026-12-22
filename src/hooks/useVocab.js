import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadState, parseImportPayload, saveState } from '../lib/storage'
import { getDueWords, isLearned, reviewWord } from '../lib/srs'
import { createWord } from '../lib/utils'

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
    setState((prev) => ({
      ...prev,
      completedQuizzes: prev.completedQuizzes + 1,
    }))
  }, [])

  const importData = useCallback((raw) => {
    const parsed = parseImportPayload(raw)
    setState((prev) => ({
      ...prev,
      words: parsed.words,
      settings: parsed.settings
        ? { ...prev.settings, ...parsed.settings }
        : prev.settings,
      completedQuizzes: parsed.completedQuizzes ?? prev.completedQuizzes,
    }))
    return parsed.words.length
  }, [])

  const exportData = useCallback(() => state, [state])

  const stats = useMemo(() => {
    const total = state.words.length
    const due = getDueWords(state.words).length
    const learned = state.words.filter(isLearned).length
    return { total, due, learned, completedQuizzes: state.completedQuizzes }
  }, [state.words, state.completedQuizzes])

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
