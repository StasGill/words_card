import { useEffect, useState } from 'react'
import { parseTags } from '../lib/utils'
import { CloseIcon } from './Icons'

const emptyForm = {
  term: '',
  translation: '',
  transcription: '',
  example: '',
  tags: '',
}

export function WordForm({ open, initialWord, onClose, onSubmit }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (initialWord) {
      setForm({
        term: initialWord.term,
        translation: initialWord.translation,
        transcription: initialWord.transcription ?? '',
        example: initialWord.example ?? '',
        tags: (initialWord.tags ?? []).join(', '),
      })
    } else {
      setForm(emptyForm)
    }
  }, [open, initialWord])

  if (!open) return null

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!form.term.trim() || !form.translation.trim()) {
      setError('Заполните слово и перевод')
      return
    }
    onSubmit({
      ...form,
      tags: parseTags(form.tags),
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0"
        aria-label="Закрыть"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:rounded-3xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {initialWord ? 'Редактировать слово' : 'Новое слово'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Слово" name="term" value={form.term} onChange={handleChange} required autoFocus />
          <Field label="Перевод" name="translation" value={form.translation} onChange={handleChange} required />
          <Field label="Транскрипция" name="transcription" value={form.transcription} onChange={handleChange} placeholder="[həˈləʊ]" />
          <Field label="Теги" name="tags" value={form.tags} onChange={handleChange} placeholder="greeting, A1" />
        </div>

        <label className="mt-3 block">
          <span className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">
            Пример предложения
          </span>
          <textarea
            name="example"
            rows={3}
            value={form.example}
            onChange={handleChange}
            className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:focus:bg-slate-800"
            placeholder="Hello, how are you?"
          />
        </label>

        {error ? <p className="mt-3 text-sm text-rose-500">{error}</p> : null}

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="flex-1 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500"
          >
            Сохранить
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-600 dark:text-slate-300">
        {label}
      </span>
      <input
        {...props}
        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
      />
    </label>
  )
}
