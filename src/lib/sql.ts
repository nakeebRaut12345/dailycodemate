import { format, type SqlLanguage } from 'sql-formatter'

export const sqlDialects = [
  ['sql', 'Standard SQL'],
  ['mysql', 'MySQL'],
  ['postgresql', 'PostgreSQL'],
  ['sqlite', 'SQLite'],
  ['transactsql', 'SQL Server'],
  ['mariadb', 'MariaDB'],
] as const

export type SqlDialect = (typeof sqlDialects)[number][0]

export type SqlFormatResult =
  | {
      ok: true
      text: string
    }
  | {
      ok: false
      error: string
    }

export function formatSql(
  input: string,
  dialect: SqlDialect,
  indent: 2 | 4,
  uppercase: boolean,
): SqlFormatResult {
  const source = input.trim()
  if (!source) return { ok: false, error: 'Paste SQL to format it.' }

  try {
    const text = format(source, {
      language: dialect as SqlLanguage,
      tabWidth: indent,
      keywordCase: uppercase ? 'upper' : 'preserve',
      linesBetweenQueries: 2,
    })
    return { ok: true, text }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not format this SQL.'
    return { ok: false, error: message }
  }
}
