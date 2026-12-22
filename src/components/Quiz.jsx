import { useEffect, useMemo, useRef, useState } from 'react'
import { compareForReview, isDue } from '../lib/srs'
import { FlipIcon, VolumeIcon } from './Icons'
import { useSpeech } from '../hooks/useSpeech'

export function Quiz({ words, settings, onReview, onChangeDirection, onComplete }) {
  const [onlyDue, setOnlyDue] = useState(true)
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const [score, setScore] = useState({ correct: 0, total: 0 })
  const [finished, setFinished] = useState(false)
  const [sessionKey, setSessionKey] = useState(0)
  const audioContextRef = useRef(null)
  const frontIsTerm = settings.cardDirection === 'term-to-translation'
  const [items, setItems] = useState(() =>
    buildSession(words, true, settings.cardDirection === 'term-to-translation'),
  )
  const { speak } = useSpeech()
  const dueCount = useMemo(() => words.filter((word) => isDue(word)).length, [words])

  useEffect(() => {
    setItems(buildSession(words, onlyDue, frontIsTerm))
    setIndex(0)
    setSelected(null)
    setScore({ correct: 0, total: 0 })
    setFinished(false)
  }, [onlyDue, frontIsTerm, sessionKey, words.length])

  const item = items[index] ?? null
  const uniqueAnswerCount = countUniqueAnswers(words, frontIsTerm)

  function resetSession(nextOnlyDue = onlyDue) {
    setOnlyDue(nextOnlyDue)
    setIndex(0)
    setSelected(null)
    setScore({ correct: 0, total: 0 })
    setFinished(false)
    setSessionKey((value) => value + 1)
  }

  function handleSelect(choice) {
    if (selected !== null || !item) return
    const known = choice === item.answer
    if (known && typeof window.AudioContext === 'function') {
      const audioContext = audioContextRef.current ?? new window.AudioContext()
      audioContextRef.current = audioContext

      const now = audioContext.currentTime
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(660, now)
      oscillator.frequency.setValueAtTime(880, now + 0.09)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
      oscillator.connect(gain)
      gain.connect(audioContext.destination)
      oscillator.start(now)
      oscillator.stop(now + 0.23)
    }
    setSelected(choice)
    setScore((prev) => ({
      correct: prev.correct + (known ? 1 : 0),
      total: prev.total + 1,
    }))
    onReview(item.word.id, known)
  }

  function handleNext() {
    if (index + 1 >= items.length) {
      setFinished(true)
      onComplete()
      return
    }
    setIndex((value) => value + 1)
    setSelected(null)
  }

  if (words.length === 0) {
    return (
      <EmptyState title="Нет слов для теста" text="Сначала добавьте слова — затем можно пройти тест." />
    )
  }

  if (uniqueAnswerCount < 4) {
    return (
      <EmptyState
        title="Нужно больше вариантов"
        text="Для теста с 4 ответами добавьте минимум 4 слова с разными переводами."
      />
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="На сегодня всё"
        text="Слов для повторения нет. Можно открыть все слова для теста."
      >
        <button
          type="button"
          onClick={() => resetSession(false)}
          className="mt-4 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Пройти тест по всем словам
        </button>
      </EmptyState>
    )
  }

  if (finished) {
    const percent = Math.round((score.correct / Math.max(1, score.total)) * 100)
    return (
      <EmptyState
        title="Тест завершён"
        text={`Правильно ${score.correct} из ${score.total} · ${percent}%`}
      >
        <button
          type="button"
          onClick={() => resetSession()}
          className="mt-4 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Пройти ещё раз
        </button>
      </EmptyState>
    )
  }

  return (
    <section className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {onlyDue ? `К повторению сегодня: ${dueCount}` : `Всего вопросов: ${items.length}`}
          {` · ${index + 1} из ${items.length}`}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => resetSession(!onlyDue)}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
          >
            {onlyDue ? 'Только сегодня' : 'Все слова'}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeDirection(frontIsTerm ? 'translation-to-term' : 'term-to-translation')
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
          >
            <FlipIcon />
            {frontIsTerm ? 'Слово → перевод' : 'Перевод → слово'}
          </button>
        </div>
      </div>

      <div className="rounded-[2rem] border border-slate-200 bg-gradient-to-br from-white to-indigo-50 p-8 shadow-xl shadow-indigo-500/10 dark:border-slate-700 dark:from-slate-900 dark:to-indigo-950/40">
        <p className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
          {frontIsTerm ? 'Выберите перевод' : 'Выберите слово'}
          {frontIsTerm ? (
            <button
              type="button"
              onClick={() => speak(item.word.term)}
              className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
              aria-label="Озвучить"
            >
              <VolumeIcon />
            </button>
          ) : null}
        </p>
        <div className="mt-8 text-center">
          <p className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {item.prompt}
          </p>
          {frontIsTerm && item.word.transcription ? (
            <p className="mt-3 text-lg text-slate-400">{item.word.transcription}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {item.choices.map((choice) => {
          const revealed = selected !== null
          const isCorrect = choice === item.answer
          const isPicked = choice === selected
          let tone =
            'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800'
          if (revealed && isCorrect) {
            tone = 'bg-emerald-500 text-white ring-emerald-400 shadow-lg shadow-emerald-500/20'
          } else if (revealed && isPicked) {
            tone = 'bg-rose-500/15 text-rose-600 ring-rose-400 dark:text-rose-300'
          }
          return (
            <button
              key={choice}
              type="button"
              disabled={revealed}
              onClick={() => handleSelect(choice)}
              className={`rounded-2xl px-4 py-3 text-left text-sm font-semibold ring-1 transition ${tone}`}
            >
              {choice}
            </button>
          )
        })}
      </div>

      {selected !== null ? (
        <button
          type="button"
          onClick={handleNext}
          className="w-full rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-500"
        >
          {index + 1 >= items.length ? 'Показать результат' : 'Дальше'}
        </button>
      ) : null}
    </section>
  )
}

function buildSession(words, onlyDue, frontIsTerm) {
  const sorted = [...words].sort(compareForReview)
  const pool = onlyDue ? sorted.filter((word) => isDue(word)) : sorted
  return buildQuizItems(pool, words, frontIsTerm)
}

function countUniqueAnswers(words, frontIsTerm) {
  const seen = new Set()
  for (const word of words) {
    seen.add(normalize(frontIsTerm ? word.translation : word.term))
  }
  return seen.size
}

function buildQuizItems(pool, allWords, frontIsTerm) {
  const getPrompt = (word) => (frontIsTerm ? word.term : word.translation)
  const getAnswer = (word) => (frontIsTerm ? word.translation : word.term)

  return pool.flatMap((word) => {
    const answer = getAnswer(word)
    const distractors = []
    const seen = new Set([normalize(answer)])

    for (const candidate of shuffle(allWords.filter((item) => item.id !== word.id))) {
      const text = getAnswer(candidate)
      const key = normalize(text)
      if (seen.has(key) || !text.trim()) continue
      seen.add(key)
      distractors.push(text)
      if (distractors.length === 3) break
    }

    if (distractors.length < 3) return []

    return [
      {
        word,
        prompt: getPrompt(word),
        answer,
        choices: shuffle([answer, ...distractors]),
      },
    ]
  })
}

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function normalize(value) {
  return value.trim().toLowerCase()
}

function EmptyState({ title, text, children }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
      <p className="text-lg font-medium text-slate-800 dark:text-slate-100">{title}</p>
      <p className="mt-2 text-sm text-slate-500">{text}</p>
      {children}
    </div>
  )
}
