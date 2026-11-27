import { useRef, useState } from 'react'
import './Page1.css'

type Question = {
  id: string | number
  question: string
  options: string[]
  answer: string
}

type QuizStage = 'upload' | 'quiz' | 'review'

function validateQuestions(value: unknown): Question[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('Your JSON file must contain a non-empty array of questions.')
  }

  const ids = new Set<string | number>()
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
    if (ids.has(question.id)) {
      throw new Error(`Question ${number} has a duplicate id.`)
    }
    ids.add(question.id)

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
      typeof question.answer !== 'string' ||
      !question.options.includes(question.answer)
    ) {
      throw new Error(`Question ${number}'s answer must exactly match one of its options.`)
    }

    return {
      id: question.id,
      question: question.question,
      options: question.options,
      answer: question.answer,
    }
  })
}

function Page1() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [stage, setStage] = useState<QuizStage>('upload')
  const [error, setError] = useState('')
  const [fileName, setFileName] = useState('')

  const handleFile = async (file?: File) => {
    if (!file) return
    setError('')
    if (!file.name.toLowerCase().endsWith('.json')) {
      setError('Please choose a .json file.')
      return
    }

    try {
      const parsed: unknown = JSON.parse(await file.text())
      const validated = validateQuestions(parsed)
      setQuestions(validated)
      setAnswers({})
      setFileName(file.name)
      setStage('quiz')
    } catch (reason) {
      setError(
        reason instanceof SyntaxError
          ? 'This file is not valid JSON. Check the formatting and try again.'
          : reason instanceof Error
            ? reason.message
            : 'Could not read this file. Please try another JSON file.',
      )
    }
  }

  const startOver = () => {
    setQuestions([])
    setAnswers({})
    setFileName('')
    setError('')
    setStage('upload')
    if (fileInput.current) fileInput.current.value = ''
  }

  const answeredCount = Object.keys(answers).length
  const correctCount = questions.filter((question) => answers[String(question.id)] === question.answer).length

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" onClick={(event) => event.preventDefault()} aria-label="Quizly home">
          <span className="brand-mark" aria-hidden="true">Q</span>
          <span>quizly<span className="brand-dot">.</span></span>
        </a>
        <span className="topbar-note">Your practice space</span>
      </header>

      <div className="page-content">
        {stage === 'upload' && (
          <section className="upload-view">
            <div className="eyebrow"><span className="eyebrow-line" /> A BETTER WAY TO PRACTICE</div>
            <h1>Make learning<br />feel <span>effortless.</span></h1>
            <p className="intro-copy">
              Bring your questions. We’ll turn them into a focused quiz, then help you see exactly how you did.
            </p>

            <div className="upload-card">
              <div className="upload-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v4A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4" />
                </svg>
              </div>
              <h2>Start with your question file</h2>
              <p>Upload a JSON file and your quiz will be ready in seconds.</p>
              <button className="primary-button" type="button" onClick={() => fileInput.current?.click()}>
                Choose a JSON file <span aria-hidden="true">↗</span>
              </button>
              <input
                ref={fileInput}
                className="visually-hidden"
                type="file"
                accept=".json,application/json"
                onChange={(event) => {
                  void handleFile(event.target.files?.[0])
                  event.target.value = ''
                }}
                aria-label="Choose a JSON quiz file"
              />
              <span className="file-hint">JSON format · Up to 10 MB</span>
              {error && <p className="error-message" role="alert">{error}</p>}
            </div>

            <div className="format-note">
              <span className="format-check" aria-hidden="true">✓</span>
              <p><strong>Simple format, no setup.</strong> Each question needs a question, options, and an answer.</p>
            </div>
          </section>
        )}

        {stage === 'quiz' && (
          <section className="quiz-view">
            <div className="quiz-heading">
              <div>
                <div className="eyebrow"><span className="eyebrow-line" /> YOUR QUIZ</div>
                <h1>Take your <span>time.</span></h1>
                <p className="intro-copy">Choose one answer for each question. You’ve got this.</p>
              </div>
              <button className="text-button" type="button" onClick={startOver}>Upload another file</button>
            </div>

            <div className="quiz-meta">
              <span className="file-chip"><span aria-hidden="true">▤</span> {fileName}</span>
              <span>{questions.length} {questions.length === 1 ? 'question' : 'questions'}</span>
            </div>

            <div className="question-list">
              {questions.map((question, index) => {
                const questionKey = String(question.id)
                return (
                  <fieldset className="question-card" key={questionKey}>
                    <legend className="question-title">
                      <span className="question-number">{String(index + 1).padStart(2, '0')}</span>
                      <span>{question.question}</span>
                    </legend>
                    <div className="options-list">
                      {question.options.map((option, optionIndex) => (
                        <label className={`option-row${answers[questionKey] === option ? ' selected' : ''}`} key={`${optionIndex}-${option}`}>
                          <input
                            type="radio"
                            name={`question-${questionKey}`}
                            value={option}
                            checked={answers[questionKey] === option}
                            onChange={() => setAnswers((current) => ({ ...current, [questionKey]: option }))}
                          />
                          <span className="custom-radio" aria-hidden="true" />
                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )
              })}
            </div>

            <div className="submit-row">
              <span className="answered-count">{answeredCount} of {questions.length} answered</span>
              <button
                className="primary-button"
                type="button"
                disabled={answeredCount !== questions.length}
                onClick={() => setStage('review')}
              >
                Submit answers <span aria-hidden="true">→</span>
              </button>
            </div>
            {answeredCount !== questions.length && (
              <p className="submit-hint">Answer every question to see your results.</p>
            )}
          </section>
        )}

        {stage === 'review' && (
          <section className="review-view">
            <div className="eyebrow"><span className="eyebrow-line" /> QUIZ COMPLETE</div>
            <h1>Here’s how you <span>did.</span></h1>
            <p className="intro-copy">A little progress is still progress. Review each answer below.</p>

            <div className="score-card">
              <div className="score-number">{correctCount}<span>/{questions.length}</span></div>
              <div className="score-copy">
                <strong>{correctCount === questions.length ? 'Perfect score!' : `${Math.round((correctCount / questions.length) * 100)}% correct`}</strong>
                <span>{correctCount === questions.length ? 'You got every question right.' : `${correctCount} ${correctCount === 1 ? 'answer' : 'answers'} correct out of ${questions.length}.`}</span>
              </div>
              <div className="score-badge" aria-hidden="true">✓</div>
            </div>

            <div className="review-list">
              {questions.map((question, index) => {
                const selectedAnswer = answers[String(question.id)]
                const isCorrect = selectedAnswer === question.answer
                return (
                  <article className={`review-card ${isCorrect ? 'review-correct' : 'review-incorrect'}`} key={String(question.id)}>
                    <div className="review-question">
                      <span className="question-number">{String(index + 1).padStart(2, '0')}</span>
                      <h2>{question.question}</h2>
                      <span className={`result-pill ${isCorrect ? 'pill-correct' : 'pill-incorrect'}`}>
                        {isCorrect ? 'Correct' : 'Review'}
                      </span>
                    </div>
                    <div className="answer-summary">
                      <div className={`answer-line${isCorrect ? ' answer-line-correct' : ' answer-line-incorrect'}`}>
                        <span className="answer-label">YOUR ANSWER</span>
                        <span>{selectedAnswer || 'Not answered'}</span>
                      </div>
                      {!isCorrect && (
                        <div className="answer-line answer-line-correct">
                          <span className="answer-label">CORRECT ANSWER</span>
                          <span>{question.answer}</span>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="review-actions">
              <button className="secondary-button" type="button" onClick={() => {
                setAnswers({})
                setStage('quiz')
              }}>
                Try again
              </button>
              <button className="primary-button" type="button" onClick={startOver}>
                Upload another quiz <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        )}
      </div>
      <footer className="page-footer">Made for curious minds <span aria-hidden="true">✳</span></footer>
    </main>
  )
}

export default Page1
