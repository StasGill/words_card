import { useEffect, useMemo, useRef, useState } from 'react'
import { isDue } from '../lib/srs'
import { FlipIcon, VolumeIcon } from './Icons'
import { useSpeech } from '../hooks/useSpeech'
import { playAnswerSound } from '../lib/audio'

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
    if (known) playAnswerSound(audioContextRef)
    setSelected(choice)
    setScore((prev) => ({
      correct: prev.correct + (known ? 1 : 0),
      total: prev.total + 1,
    }))
    onReview(item.word.id, known)
    if (index + 1 >= items.length) onComplete()
  }

  function handleNext() {
    if (index + 1 >= items.length) {
      setFinished(true)
      playCompletionSound(audioContextRef)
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
        <CatThumbsUp />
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
  const pool = onlyDue ? words.filter((word) => isDue(word)) : words
  return shuffle(buildQuizItems(pool, words, frontIsTerm)).slice(0, 10)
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

function CatThumbsUp() {
  return (
    <svg
      className="mx-auto mt-5 h-36 w-36"
      viewBox="0 0 128 128"
      fill="none"
      role="img"
      aria-label="Рыжий кот показывает большой палец вверх"
    >
      <ellipse cx="62" cy="117" rx="33" ry="5" fill="#CBD5E1" opacity=".55" />
      <path
        d="M37 99c-13 3-20-4-18-13 1-5 5-8 10-10"
        stroke="#9A3412"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M39 115c-5-14-2-29 7-39l10-10h26l11 11c7 9 10 21 7 38H39Z"
        fill="#F97316"
        stroke="#9A3412"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M45 42 39 15l24 13c7-2 14-2 21 0l23-13-4 29c5 7 7 15 5 23-3 15-17 25-35 25S41 82 38 67c-2-9 1-18 7-25Z"
        fill="#FB923C"
        stroke="#9A3412"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="m45 27 13 7-10 8-3-15Zm49 0-13 7 10 8 3-15Z" fill="#FDBA74" />
      <path
        d="M48 53c4-4 9-4 13 0m15 0c4-4 9-4 13 0"
        stroke="#7C2D12"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="m67 61 5 4-5 4-5-4 5-4Z" fill="#7C2D12" />
      <path
        d="M67 69c-2 5-8 6-11 2m11-2c2 5 8 6 11 2m-42-9-13-3m13 9-13 2m55-8 13-3m-13 9 13 2"
        stroke="#7C2D12"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M79 94h10c9-4 14-10 16-20l2-13c1-5 7-5 8 1l1 10 5-2c4-1 7 3 5 6l-2 4c3 2 3 5 1 7l-2 3c1 3-1 6-5 6h-12c-5 7-13 10-23 10h-4V94Z"
        fill="#FDBA74"
        stroke="#9A3412"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M28 34h5m-2.5-2.5v5m75 5h5m-2.5-2.5v5"
        stroke="#F59E0B"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function playCompletionSound(audioContextRef) {
  if (typeof window.AudioContext !== 'function') return

  const audioContext = audioContextRef.current ?? new window.AudioContext()
  audioContextRef.current = audioContext
  const notes = [523.25, 659.25, 783.99, 1046.5]
  const startAt = audioContext.currentTime + 0.25

  notes.forEach((frequency, index) => {
    const start = startAt + index * 0.11
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.1, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2)
    oscillator.connect(gain)
    gain.connect(audioContext.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.21)
  })
}
