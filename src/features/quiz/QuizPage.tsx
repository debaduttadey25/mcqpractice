import { useRef, useState } from 'react'
import './quiz.css'
import type { Question, QuizStage } from './types'
import { validateQuestions } from './validation'

const questionFormat = `[
  {
    "id": 1,
    "question": "Which keyword declares a variable?",
    "options": ["var", "int", "string", "define"],
    "correctAnswer": 0
  }
]`

function QuizPage() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [stage, setStage] = useState<QuizStage>('upload')
  const [error, setError] = useState('')
  const [fileName, setFileName] = useState('')
  const [pastedJson, setPastedJson] = useState('')
  const [copyStatus, setCopyStatus] = useState('')

  const loadJson = (jsonText: string, sourceName: string) => {
    setError('')
    try {
      const parsed: unknown = JSON.parse(jsonText)
      const validated = validateQuestions(parsed)
      setQuestions(validated)
      setAnswers({})
      setFileName(sourceName)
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

  const handleFile = async (file?: File) => {
    if (!file) return
    setError('')
    if (!file.name.toLowerCase().endsWith('.json')) {
      setError('Please choose a .json file.')
      return
    }

    try {
      loadJson(await file.text(), file.name)
    } catch {
      setError('Could not read this file. Please try another JSON file.')
    }
  }

  const copyQuestionFormat = async () => {
    try {
      if (!navigator.clipboard) {
        setCopyStatus('Clipboard access is unavailable. Select and copy the example instead.')
        return
      }
      await navigator.clipboard.writeText(questionFormat)
      setCopyStatus('Example copied to clipboard.')
    } catch {
      setCopyStatus('Could not copy. Select and copy the example instead.')
    }
  }

  const startOver = () => {
    setQuestions([])
    setAnswers({})
    setFileName('')
    setError('')
    setPastedJson('')
    setStage('upload')
    if (fileInput.current) fileInput.current.value = ''
  }

  const answeredCount = Object.keys(answers).length
  const correctCount = questions.filter((question) => answers[String(question.id)] === question.correctAnswer).length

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

            <div className="upload-grid">
              <div className="upload-card">
                <div className="upload-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v4A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4" />
                  </svg>
                </div>
                <h2>Bring your questions</h2>
                <p>Upload a JSON file or paste your JSON below.</p>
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
                <span className="file-hint">JSON file · Up to 10 MB</span>
                <div className="input-divider"><span>OR PASTE JSON</span></div>
                <textarea
                  className="json-textarea"
                  value={pastedJson}
                  onChange={(event) => setPastedJson(event.target.value)}
                  placeholder={'[\n  {\n    "id": 1,\n    "question": "Which keyword declares a variable?",\n    "options": ["var", "int", "string", "define"],\n    "correctAnswer": 0\n  }\n]'}
                  aria-label="Paste quiz JSON"
                  spellCheck={false}
                />
                <button
                  className="primary-button paste-button"
                  type="button"
                  disabled={!pastedJson.trim()}
                  onClick={() => loadJson(pastedJson, 'Pasted JSON')}
                >
                  Create quiz from JSON <span aria-hidden="true">→</span>
                </button>
                {error && <p className="error-message" role="alert">{error}</p>}
              </div>

              <div className="format-guide">
                <div className="format-guide-heading">
                  <div>
                    <h3>Question format</h3>
                    <p>Use this structure for each question in your JSON array.</p>
                  </div>
                  <button className="copy-button" type="button" onClick={() => void copyQuestionFormat()}>
                    Copy example
                  </button>
                </div>
                <pre className="format-example"><code>{questionFormat}</code></pre>
                <ul className="format-instructions">
                  <li><code>id</code> should be unique for each question.</li>
                  <li><code>options</code> needs at least two answer choices.</li>
                  <li><code>correctAnswer</code> is a zero-based option number: 0 is the first choice, 1 the second, and so on.</li>
                </ul>
                <p className="copy-status" role="status" aria-live="polite">{copyStatus}</p>
              </div>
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
                        <label className={`option-row${answers[questionKey] === optionIndex ? ' selected' : ''}`} key={`${optionIndex}-${option}`}>
                          <input
                            type="radio"
                            name={`question-${questionKey}`}
                            value={optionIndex}
                            checked={answers[questionKey] === optionIndex}
                            onChange={() => setAnswers((current) => ({ ...current, [questionKey]: optionIndex }))}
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
                const isCorrect = selectedAnswer === question.correctAnswer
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
                        <span>{selectedAnswer === undefined ? 'Not answered' : question.options[selectedAnswer]}</span>
                      </div>
                      {!isCorrect && (
                        <div className="answer-line answer-line-correct">
                          <span className="answer-label">CORRECT ANSWER</span>
                          <span>{question.options[question.correctAnswer]}</span>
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
      {/* <footer className="page-footer">Made for curious minds <span aria-hidden="true">✳</span></footer> */}
    </main>
  )
}

export default QuizPage
