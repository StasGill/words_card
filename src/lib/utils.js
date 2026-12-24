export function createWord(fields) {
  return {
    id: crypto.randomUUID(),
    term: fields.term.trim(),
    translation: fields.translation.trim(),
    transcription: fields.transcription?.trim() ?? '',
    example: fields.example?.trim() ?? '',
    tags: parseTags(fields.tags),
    createdAt: new Date().toISOString(),
    lastReviewed: null,
    nextReview: null,
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
    correctCount: 0,
    incorrectCount: 0,
  }
}

export function parseTags(input) {
  if (Array.isArray(input)) {
    return [...new Set(input.map((tag) => String(tag).trim()).filter(Boolean))]
  }
  if (typeof input !== 'string') return []
  return [
    ...new Set(
      input
        .split(/[,#]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ]
}

export function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  })
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getPreviousLocalDateKey(date = new Date()) {
  return getLocalDateKey(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1),
  )
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
