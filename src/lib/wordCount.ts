export type WordCountStats = {
  characters: number
  charactersNoSpaces: number
  words: number
  uniqueWords: number
  sentences: number
  paragraphs: number
  lines: number
  readingMinutes: number
}

const WORDS_PER_MINUTE = 200

export function countWords(value: string): WordCountStats {
  const trimmed = value.trim()
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : []
  const unique = new Set(
    words
      .map((word) => word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
      .filter(Boolean),
  )
  const sentences = trimmed
    ? (trimmed.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? []).filter((part) => part.trim()).length
    : 0
  const paragraphs = trimmed
    ? value
        .split(/\n\s*\n/)
        .map((part) => part.trim())
        .filter(Boolean).length
    : 0

  return {
    characters: value.length,
    charactersNoSpaces: value.replace(/\s/g, '').length,
    words: words.length,
    uniqueWords: unique.size,
    sentences,
    paragraphs,
    lines: value.length === 0 ? 0 : value.split(/\r\n|\r|\n/).length,
    readingMinutes: words.length === 0 ? 0 : Math.max(1, Math.ceil(words.length / WORDS_PER_MINUTE)),
  }
}

export function formatWordCountSummary(stats: WordCountStats): string {
  return [
    `${stats.words} ${stats.words === 1 ? 'word' : 'words'}`,
    `${stats.characters} ${stats.characters === 1 ? 'character' : 'characters'}`,
    `${stats.charactersNoSpaces} without spaces`,
    `${stats.sentences} ${stats.sentences === 1 ? 'sentence' : 'sentences'}`,
    `${stats.paragraphs} ${stats.paragraphs === 1 ? 'paragraph' : 'paragraphs'}`,
    `${stats.lines} ${stats.lines === 1 ? 'line' : 'lines'}`,
    `${stats.uniqueWords} unique ${stats.uniqueWords === 1 ? 'word' : 'words'}`,
    stats.readingMinutes === 0 ? '0 min read time' : `${stats.readingMinutes} min read time`,
  ].join(' · ')
}
