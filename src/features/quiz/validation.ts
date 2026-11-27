import type { Question } from './types'

export function validateQuestions(value: unknown): Question[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('Your JSON file must contain a non-empty array of questions.')
  }

  const ids = new Set<string>()
  return value.map((item, index) => {
    const number = index + 1
    if (!item || typeof item !== 'object') {
      throw new Error(`Question ${number} must be an object.`)
    }

    const question = item as Record<string, unknown>
    if (
      (typeof question.id !== 'string' && typeof question.id !== 'number') ||
      (typeof question.id === 'string' && !question.id.trim()) ||
      (typeof question.id === 'number' && !Number.isFinite(question.id))
    ) {
      throw new Error(`Question ${number} needs a string or number id.`)
    }
    const id = String(question.id)
    if (ids.has(id)) {
      throw new Error(`Question ${number} has a duplicate id.`)
    }
    ids.add(id)

    if (typeof question.question !== 'string' || !question.question.trim()) {
      throw new Error(`Question ${number} needs question text.`)
    }
    if (
      !Array.isArray(question.options) ||
      question.options.length < 2 ||
      question.options.some((option) => typeof option !== 'string' || !option.trim())
    ) {
      throw new Error(`Question ${number} needs at least two non-empty options.`)
    }
    if (
      typeof question.correctAnswer !== 'number' ||
      !Number.isInteger(question.correctAnswer) ||
      question.correctAnswer < 0 ||
      question.correctAnswer >= question.options.length
    ) {
      throw new Error(`Question ${number}'s correctAnswer must be a number without quotes from 0 to ${question.options.length - 1} (for example, "correctAnswer": 0 selects the first option).`)
    }

    return {
      id: question.id,
      question: question.question,
      options: question.options,
      correctAnswer: question.correctAnswer,
    }
  })
}
