import type { LangError } from './ast'

export class SyntaxError_ extends Error {
  readonly line: number
  readonly column: number

  constructor(message: string, line: number, column: number) {
    super(`line ${line}, column ${column}: ${message}`)
    this.name = 'SyntaxError'
    this.line = line
    this.column = column
  }

  toLangError(): LangError {
    return {
      kind: 'syntax',
      message: this.message.replace(/^line \d+, column \d+: /, ''),
      line: this.line,
      column: this.column,
    }
  }
}

export class EvalError_ extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EvalError'
  }

  toLangError(): LangError {
    return { kind: 'eval', message: this.message }
  }
}

export function formatLangError(error: LangError): string {
  if (error.kind === 'syntax' && error.line != null && error.column != null) {
    return `Syntax error at line ${error.line}, column ${error.column}: ${error.message}`
  }
  if (error.kind === 'syntax') return `Syntax error: ${error.message}`
  return `Evaluation error: ${error.message}`
}
