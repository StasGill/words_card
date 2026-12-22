import { useMemo, useState } from 'react'
import { formatDate } from '../lib/utils'
import { isDue, isLearned } from '../lib/srs'
import { PencilIcon, PlusIcon, SearchIcon, TrashIcon, VolumeIcon } from './Icons'
import { useSpeech } from '../hooks/useSpeech'

export function WordList({ words, onAdd, onEdit, onDelete }) {
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState('')

  const { speak, isSupported } = useSpeech();



  const tags = useMemo(
    () => [...new Set(words.flatMap((word) => word.tags))].sort((a, b) => a.localeCompare(b, 'ru')),
    [words],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return words.filter((word) => {
      const matchesQuery =
        !q ||
        word.term.toLowerCase().includes(q) ||
        word.translation.toLowerCase().includes(q) ||
        word.example.toLowerCase().includes(q) ||
        word.tags.some((tag) => tag.toLowerCase().includes(q))
      const matchesTag = !activeTag || word.tags.includes(activeTag)
      return matchesQuery && matchesTag
    })
  }, [words, query, activeTag])
  

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
            <SearchIcon className="h-4 w-4" />
          </span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск по слову, переводу или тегу"
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </label>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-500"
        >
          <PlusIcon className="h-4 w-4" />
          Добавить слово
        </button>
      </div>

      {tags.length > 0 ? (
        <div
          className="flex w-full flex-nowrap gap-2 overflow-x-auto pb-1 pt-2.5"
          role="group"
          aria-label="Фильтр по тегам"
        >
          <TagChip active={!activeTag} onClick={() => setActiveTag('')}>
            Все
          </TagChip>
          {tags.map((tag) => (
            <TagChip key={tag} active={activeTag === tag} onClick={() => setActiveTag(tag)}>
              {tag}
            </TagChip>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <p className="text-lg font-medium text-slate-800 dark:text-slate-100">
            {words.length === 0 ? 'Пока нет слов' : 'Ничего не найдено'}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            {words.length === 0
              ? 'Добавьте первое слово, чтобы начать занятия.'
              : 'Попробуйте другой запрос или тег.'}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {filtered.map((word) => (
            <li
              key={word.id}
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{word.term}</h3>
                    {word.transcription ? (
                      <span className="text-sm text-slate-400">{word.transcription}</span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-indigo-600 dark:text-indigo-300">{word.translation}</p>
                  {word.example ? (
                    <p className="mt-2 text-sm italic text-slate-500 dark:text-slate-400">
                      {word.example}
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {word.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                    <StatusBadge word={word} />
                    <span className="text-xs text-slate-400">
                      повтор {formatDate(word.nextReview)}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      speak(word.term)
                    }}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    aria-label="Озвучить"
                  >
                    <VolumeIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(word)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                    aria-label="Редактировать"
                  >
                    <PencilIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(word)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    aria-label="Удалить"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function TagChip({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
        active
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
      }`}
    >
      {children}
    </button>
  )
}

function StatusBadge({ word }) {
  if (isDue(word)) {
    return (
      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
        повторить
      </span>
    )
  }
  if (isLearned(word)) {
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
        изучено
      </span>
    )
  }
  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      {word.repetitions > 0 ? 'в интервале' : 'новое'}
    </span>
  )
}
