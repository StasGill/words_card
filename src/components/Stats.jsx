import { isDue } from '../lib/srs'
import { formatDate } from '../lib/utils'

export function Stats({ words, stats }) {
  const accuracy =
    words.reduce((sum, word) => sum + word.correctCount, 0) /
    Math.max(
      1,
      words.reduce((sum, word) => sum + word.correctCount + word.incorrectCount, 0),
    )

  const upcoming = [...words]
    .filter((word) => word.nextReview && !isDue(word))
    .sort((a, b) => new Date(a.nextReview) - new Date(b.nextReview))
    .slice(0, 5)

  const hard = [...words]
    .filter((word) => word.incorrectCount > 0)
    .sort((a, b) => b.incorrectCount - a.incorrectCount)
    .slice(0, 5)

  return (
    <section className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Всего слов" value={stats.total} hint="в словаре" />
        <StatCard label="Изучено" value={stats.learned} hint="интервал 6+ дней" accent="emerald" />
        <StatCard label="Нужно повторить" value={stats.due} hint="сегодня и просроченные" accent="amber" />
        <StatCard label="Тестов пройдено" value={stats.completedQuizzes} hint="всего" />
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-medium text-slate-500">Точность ответов</p>
        <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
          {Math.round(accuracy * 100)}%
        </p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500"
            style={{ width: `${Math.round(accuracy * 100)}%` }}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ListCard title="Ближайшие повторения">
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">Пока нет запланированных повторов.</p>
          ) : (
            upcoming.map((word) => (
              <li key={word.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium text-slate-800 dark:text-slate-100">{word.term}</span>
                <span className="text-slate-400">{formatDate(word.nextReview)}</span>
              </li>
            ))
          )}
        </ListCard>
        <ListCard title="Сложные слова">
          {hard.length === 0 ? (
            <p className="text-sm text-slate-500">Ошибок пока нет — отличный старт.</p>
          ) : (
            hard.map((word) => (
              <li key={word.id} className="flex items-center justify-between py-2 text-sm">
                <span className="font-medium text-slate-800 dark:text-slate-100">{word.term}</span>
                <span className="text-rose-500">{word.incorrectCount} ошибок</span>
              </li>
            ))
          )}
        </ListCard>
      </div>

      {words.length > 0 ? (
        <p className="text-xs text-slate-400">
          Изученными считаются слова с двумя успешными повторениями или интервалом от 6 дней.
        </p>
      ) : null}
    </section>
  )
}

function StatCard({ label, value, hint, accent = 'indigo' }) {
  const tones = {
    indigo: 'from-indigo-500/15 to-transparent text-indigo-600 dark:text-indigo-300',
    emerald: 'from-emerald-500/15 to-transparent text-emerald-600 dark:text-emerald-300',
    amber: 'from-amber-500/15 to-transparent text-amber-600 dark:text-amber-300',
  }

  return (
    <article className={`rounded-3xl border border-slate-200 bg-gradient-to-br ${tones[accent]} p-5 dark:border-slate-800 dark:bg-slate-900`}>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs opacity-80">{hint}</p>
    </article>
  )
}

function ListCard({ title, children }) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="mb-2 font-semibold text-slate-900 dark:text-white">{title}</h3>
      <ul>{children}</ul>
    </article>
  )
}
