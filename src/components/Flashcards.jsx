import { useEffect, useMemo, useRef, useState } from 'react'
import { compareForReview, isDue } from '../lib/srs'
import { FlipIcon, VolumeIcon } from './Icons'
import { useSpeech } from '../hooks/useSpeech'
import { playAnswerSound } from '../lib/audio'

export function Flashcards({ words, settings, onReview, onChangeDirection }) {
  const queue = useMemo(() => [...words].sort(compareForReview), [words])
  const dueCount = useMemo(() => words.filter((word) => isDue(word)).length, [words])
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [onlyDue, setOnlyDue] = useState(true)
  const audioContextRef = useRef(null)
  const { speak, isSupported } = useSpeech()
  const lastSpokenCardRef = useRef(null)

  const visibleQueue = onlyDue ? queue.filter((word) => isDue(word)) : queue
  const card = visibleQueue[index] ?? null
  const remaining = visibleQueue.length

  useEffect(() => {
    setIndex(0)
    setFlipped(false)
  }, [words.length, onlyDue])

  useEffect(() => {
    if (index >= visibleQueue.length) {
      setIndex(0)
      setFlipped(false)
    }
  }, [index, visibleQueue.length])

  useEffect(() => {
    if (!card) {
      lastSpokenCardRef.current = null
      return
    }
    if (!isSupported || lastSpokenCardRef.current === card.id) return

    lastSpokenCardRef.current = card.id
    speak(card.term)
  }, [card, isSupported, speak])

  const frontIsTerm = settings.cardDirection === 'term-to-translation'

  function handleAnswer(known) {
    if (!card) return
    playAnswerSound(audioContextRef)
    onReview(card.id, known)
    setFlipped(false)
  }

  if (words.length === 0) {
    return (
      <EmptyState title="Нет карточек" text="Сначала добавьте слова — затем можно начать тренировку." />
    )
  }

  if (!card) {
    return (
      <EmptyState
        title="На сегодня всё"
        text="Слов для повторения нет. Можно открыть все карточки."
      >
        <button
          type="button"
          onClick={() => setOnlyDue(false)}
          className="mt-4 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Повторить все слова
        </button>
      </EmptyState>
    )
  }

  const front = frontIsTerm ? card.term : card.translation
  const back = frontIsTerm ? card.translation : card.term

  return (
    <section className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {onlyDue ? `К повторению сегодня: ${dueCount}` : `Всего карточек: ${remaining}`}
          {remaining > 0 ? ` · ${index + 1} из ${remaining}` : null}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOnlyDue((value) => !value)}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
          >
            {onlyDue ? 'Только сегодня' : 'Все слова'}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeDirection(
                frontIsTerm ? 'translation-to-term' : 'term-to-translation',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
          >
            <FlipIcon />
            {frontIsTerm ? 'Слово → перевод' : 'Перевод → слово'}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((value) => !value)}
        className="group w-full text-left"
      >
        <div className="relative min-h-[280px] rounded-[2rem] border border-slate-200 bg-gradient-to-br from-white to-indigo-50 p-8 shadow-xl shadow-indigo-500/10 transition duration-300 hover:-translate-y-0.5 dark:border-slate-700 dark:from-slate-900 dark:to-indigo-950/40">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400 flex justify-between items-center">
            {flipped ? 'Ответ' : 'Нажмите, чтобы перевернуть'}
            <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      speak(card.term)
                    }}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    aria-label="Озвучить"
                  >
                    <VolumeIcon />
                  </button>
          </p>
          <div className="mt-8 text-center">
            <p className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              {flipped ? back : front}
            </p>
            {!flipped && frontIsTerm && card.transcription ? (
              <p className="mt-3 text-lg text-slate-400">{card.transcription}</p>
            ) : null}
            {flipped && !frontIsTerm && card.transcription ? (
              <p className="mt-3 text-lg text-slate-400">{card.transcription}</p>
            ) : null}
            {flipped && card.example ? (
              <p className="mx-auto mt-6 max-w-md text-base italic text-slate-500 dark:text-slate-400">
                {card.example}
              </p>
            ) : null}
          </div>
          {card.tags.length > 0 ? (
            <div className="absolute bottom-6 left-8 flex flex-wrap gap-2">
              {card.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleAnswer(false)}
          className="rounded-2xl bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-600 ring-1 ring-rose-500/20 hover:bg-rose-500/15 dark:text-rose-300"
        >
          Не знаю
        </button>
        <button
          type="button"
          onClick={() => handleAnswer(true)}
          className="rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 hover:bg-emerald-400"
        >
          Знаю
        </button>
      </div>
    </section>
  )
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
