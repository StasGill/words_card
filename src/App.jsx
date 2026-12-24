import { useRef, useState } from 'react'
import { Flashcards } from './components/Flashcards'
import { Quiz } from './components/Quiz'
import {
  BookIcon,
  CardsIcon,
  ChartIcon,
  DownloadIcon,
  QuizIcon,
  SettingsIcon,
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
  const [learnedOnly, setLearnedOnly] = useState(false)
  const [needsStudyOnly, setNeedsStudyOnly] = useState(false)
  const [wordListResetKey, setWordListResetKey] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState('')
  const wordsFileRef = useRef(null)
  const settingsFileRef = useRef(null)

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

  function handleExportWords() {
    const stamp = new Date().toISOString().slice(0, 10)
    downloadJson(`vocab-words-${stamp}.json`, { words: vocab.words })
    showToast('Слова экспортированы')
  }

  function handleExportSettings() {
    const stamp = new Date().toISOString().slice(0, 10)
    const { settings, completedQuizzes, dailyQuizProgress, quizStreak, lastQuizDate } =
      vocab.exportData()
    downloadJson(`vocab-settings-${stamp}.json`, {
      settings,
      completedQuizzes,
      dailyQuizProgress,
      quizStreak,
      lastQuizDate,
    })
    showToast('Настройки экспортированы')
  }

  async function handleImport(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const confirmed = window.confirm(
        'Импорт заменит данные, которые содержатся в выбранном JSON-файле. Продолжить?',
      )
      if (!confirmed) return
      const result = vocab.importData(text)
      if (result.wordsImported && result.settingsImported) {
        showToast(`Импортировано слов: ${result.wordCount} и настройки`)
      } else if (result.wordsImported) {
        showToast(`Импортировано слов: ${result.wordCount}`)
      } else {
        showToast('Настройки импортированы')
      }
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
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-indigo-500">Словарик</p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Учим слова
            </h1>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('settings')}
              className="rounded-2xl p-2.5 text-slate-500 hover:bg-white hover:shadow-sm dark:hover:bg-slate-900"
              aria-label="Настройки"
            >
              <SettingsIcon />
            </button>
          </div>
        </header>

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
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MiniStat
            label="Всего"
            value={vocab.stats.total}
            active={tab === 'words' && !learnedOnly && !needsStudyOnly}
            ariaLabel="Показать все слова"
            onClick={() => {
              setTab('words')
              setLearnedOnly(false)
              setNeedsStudyOnly(false)
              setWordListResetKey((value) => value + 1)
            }}
          />
          <MiniStat
            label="Изучено"
            value={vocab.stats.learned}
            active={tab === 'words' && learnedOnly && !needsStudyOnly}
            ariaLabel="Показать изученные слова"
            onClick={() => {
              setTab('words')
              setLearnedOnly(true)
              setNeedsStudyOnly(false)
              setWordListResetKey((value) => value + 1)
            }}
          />
          <MiniStat
            label="Нужно изучить"
            value={vocab.stats.total - vocab.stats.learned}
            active={tab === 'words' && needsStudyOnly}
            ariaLabel="Показать слова, которые нужно изучить"
            onClick={() => {
              setTab('words')
              setLearnedOnly(false)
              setNeedsStudyOnly(true)
              setWordListResetKey((value) => value + 1)
            }}
          />
          <MiniStat
            label="Дней подряд"
            value={vocab.stats.quizStreak}
          />
        </div>


        {tab === 'words' ? (
          <WordList
            key={`${learnedOnly ? 'learned' : needsStudyOnly ? 'study' : 'all'}-${wordListResetKey}`}
            words={vocab.words}
            learnedOnly={learnedOnly}
            needsStudyOnly={needsStudyOnly}
            onClearLearnedFilter={() => setLearnedOnly(false)}
            onClearNeedsStudyFilter={() => setNeedsStudyOnly(false)}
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
            onChangeDirection={(cardDirection) => vocab.updateSettings({ cardDirection })}
          />
        ) : null}

        {tab === 'quiz' ? (
          <Quiz
            words={vocab.words}
            settings={vocab.settings}
            onReview={vocab.review}
            onComplete={vocab.completeQuiz}
            onChangeDirection={(cardDirection) => vocab.updateSettings({ cardDirection })}
          />
        ) : null}

        {tab === 'stats' ? <Stats words={vocab.words} stats={vocab.stats} /> : null}

        {tab === 'settings' ? (
          <section className="space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-white">Оформление</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Выберите тему приложения.</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { value: 'light', label: 'Светлая' },
                  { value: 'dark', label: 'Тёмная' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={vocab.settings.theme === option.value}
                    onClick={() => vocab.updateSettings({ theme: option.value })}
                    className={`rounded-2xl px-4 py-3 text-sm font-medium ring-1 transition ${
                      vocab.settings.theme === option.value
                        ? 'bg-indigo-600 text-white ring-indigo-600'
                        : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-white">Направление карточек</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Выберите, что показывать первым: слово или перевод.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { value: 'term-to-translation', label: 'Слово → перевод' },
                  { value: 'translation-to-term', label: 'Перевод → слово' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={vocab.settings.cardDirection === option.value}
                    onClick={() => vocab.updateSettings({ cardDirection: option.value })}
                    className={`rounded-2xl px-4 py-3 text-sm font-medium ring-1 transition ${
                      vocab.settings.cardDirection === option.value
                        ? 'bg-indigo-600 text-white ring-indigo-600'
                        : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-white">Цель на день</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Сколько тестов вы хотите проходить каждый день?
              </p>
              <label className="mt-4 flex max-w-xs items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                Тестов в день
                <input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  value={vocab.settings.quizDailyGoal}
                  onChange={(event) => {
                    const goal = Number(event.target.value)
                    if (Number.isSafeInteger(goal) && goal >= 1 && goal <= 100) {
                      vocab.updateSettings({ quizDailyGoal: goal })
                    }
                  }}
                  className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </label>
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                Сегодня пройдено {vocab.stats.quizzesToday} из {vocab.stats.quizDailyGoal} тестов
              </p>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-label="Прогресс дневной цели тестов"
                aria-valuemin={0}
                aria-valuemax={vocab.stats.quizDailyGoal}
                aria-valuenow={Math.min(vocab.stats.quizzesToday, vocab.stats.quizDailyGoal)}
              >
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      (vocab.stats.quizzesToday / vocab.stats.quizDailyGoal) * 100,
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-white">Слова</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Импортируйте или экспортируйте слова отдельно от настроек.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => wordsFileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  <UploadIcon className="h-4 w-4" />
                  Загрузить слова
                </button>
                <button
                  type="button"
                  onClick={handleExportWords}
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
                >
                  <DownloadIcon className="h-4 w-4" />
                  Выгрузить слова
                </button>
              </div>
              <input
                ref={wordsFileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImport}
              />
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-900 dark:text-white">Настройки</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Сохраните или загрузите настройки и прогресс тестов отдельно.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => settingsFileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  <UploadIcon className="h-4 w-4" />
                  Загрузить настройки
                </button>
                <button
                  type="button"
                  onClick={handleExportSettings}
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
                >
                  <DownloadIcon className="h-4 w-4" />
                  Выгрузить настройки
                </button>
              </div>
              <input
                ref={settingsFileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImport}
              />
            </div>
          </section>
        ) : null}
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

function MiniStat({ label, value, onClick, active = false, ariaLabel }) {
  const className = `w-full rounded-2xl bg-white/80 px-3 py-3 text-center ring-1 ring-slate-200 backdrop-blur dark:bg-slate-900/70 dark:ring-slate-800 ${
    onClick
      ? 'cursor-pointer transition hover:ring-2 hover:ring-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500'
      : ''
  }`
  const content = (
    <>
      <p className="text-lg font-semibold text-slate-900 dark:text-white">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
    </>
  )

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${label}: ${value}. ${ariaLabel ?? ''}`}
      className={className}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  )
}
