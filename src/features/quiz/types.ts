export type Question = {
  id: string | number
  question: string
  options: string[]
  correctAnswer: number
}

export type QuizStage = 'upload' | 'setup' | 'quiz' | 'review'
