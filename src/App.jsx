import { useRef, useState } from 'react'
import { Flashcards } from './components/Flashcards'
import { Quiz } from './components/Quiz'
import {
  BookIcon,
  CardsIcon,
  ChartIcon,
  DownloadIcon,
  MoonIcon,
  QuizIcon,
  SunIcon,
  UploadIcon,
} from './components/Icons'
import { Stats } from './components/Stats'
import { WordForm } from './components/WordForm'
import { WordList } from './components/WordList'
import { useVocab } from './hooks/useVocab'
import { downloadJson } from './lib/utils'

const TABS = [
  { id: 'words', label: 'Слова', icon: BookIcon },
  { id: 'cards', label: 'Карточки', icon: CardsIcon },
  { id: 'quiz', label: 'Тест', icon: QuizIcon },
  { id: 'stats', label: 'Статистика', icon: ChartIcon },
]

export default function App() {
  const vocab = useVocab()
  const [tab, setTab] = useState('words')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState('')
  const fileRef = useRef(null)

  function showToast(message) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  function handleSaveWord(fields) {
    if (editing) {
      vocab.updateWord(editing.id, fields)
      showToast('Слово обновлено')
    } else {
      vocab.addWord(fields)
      showToast('Слово добавлено')
    }
    setEditing(null)
  }

  function handleDelete(word) {
    const confirmed = window.confirm(`Удалить «${word.term}»?`)
    if (!confirmed) return
    vocab.deleteWord(word.id)
    showToast('Слово удалено')
  }

  function handleExport() {
    const stamp = new Date().toISOString().slice(0, 10)
    downloadJson(`vocab-${stamp}.json`, vocab.exportData())
    showToast('Словарь экспортирован')
  }

  async function handleImport(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const confirmed = window.confirm(
        'Импорт заменит текущий словарь. Продолжить?',
      )
      if (!confirmed) return
      const count = vocab.importData(text)
      showToast(`Импортировано слов: ${count}`)
    } catch (error) {
      showToast(error.message || 'Не удалось импортировать файл')
    }
  }

  return (
    <div className="min-h-svh bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-500/10" />
        <div className="absolute -right-16 top-24 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl dark:bg-violet-600/10" />
      </div>

      <div className="relative mx-auto flex min-h-svh max-w-3xl flex-col px-4 pb-24 pt-6 sm:px-6">
        <header className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-500">Vocab</p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Карточки слов
            </h1>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                vocab.updateSettings({
                  theme: vocab.settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              className="rounded-2xl p-2.5 text-slate-500 hover:bg-white hover:shadow-sm dark:hover:bg-slate-900"
              aria-label="Переключить тему"
            >
              {vocab.settings.theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="rounded-2xl p-2.5 text-slate-500 hover:bg-white hover:shadow-sm dark:hover:bg-slate-900"
              aria-label="Экспорт JSON"
            >
              <DownloadIcon />
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-2xl p-2.5 text-slate-500 hover:bg-white hover:shadow-sm dark:hover:bg-slate-900"
              aria-label="Импорт JSON"
            >
              <UploadIcon />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImport}
            />
          </div>
        </header>

        <div className="mb-6 grid grid-cols-3 gap-2">
          <MiniStat label="Всего" value={vocab.stats.total} />
          <MiniStat label="Изучено" value={vocab.stats.learned} />
          <MiniStat label="Повторить" value={vocab.stats.due} />
        </div>

        <nav className="mb-6 grid grid-cols-4 gap-2 rounded-2xl bg-white/80 p-1 ring-1 ring-slate-200 backdrop-blur dark:bg-slate-900/80 dark:ring-slate-800">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            )
          })}
        </nav>

        {tab === 'words' ? (
          <WordList
            words={vocab.words}
            onAdd={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            onEdit={(word) => {
              setEditing(word)
              setFormOpen(true)
            }}
            onDelete={handleDelete}
          />
        ) : null}

        {tab === 'cards' ? (
          <Flashcards
            words={vocab.words}
            settings={vocab.settings}
            onReview={vocab.review}
            onComplete={vocab.completeQuiz}
            onChangeDirection={(cardDirection) => vocab.updateSettings({ cardDirection })}
          />
        ) : null}

        {tab === 'quiz' ? (
          <Quiz
            words={vocab.words}
            settings={vocab.settings}
            onReview={vocab.review}
            onChangeDirection={(cardDirection) => vocab.updateSettings({ cardDirection })}
          />
        ) : null}

        {tab === 'stats' ? <Stats words={vocab.words} stats={vocab.stats} /> : null}
      </div>

      <WordForm
        open={formOpen}
        initialWord={editing}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSaveWord}
      />

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-lg dark:bg-white dark:text-slate-900">
          {toast}
        </div>
      ) : null}
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl bg-white/80 px-3 py-3 text-center ring-1 ring-slate-200 backdrop-blur dark:bg-slate-900/70 dark:ring-slate-800">
      <p className="text-lg font-semibold text-slate-900 dark:text-white">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
    </div>
  )
}
