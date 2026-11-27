import { useEffect, useRef, useState } from 'react'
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

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

type FontSizeControlProps = {
  label: string
  size: number
  minSize: number
  maxSize: number
  onChange: (size: number) => void
}

function FontSizeControl({ label, size, minSize, maxSize, onChange }: FontSizeControlProps) {
  return (
    <div className="font-size-control">
      <span>{label}</span>
      <div className="font-size-buttons" role="group" aria-label={`${label} font size`}>
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()} font size`}
          disabled={size <= minSize}
          onClick={() => onChange(Math.max(minSize, size - 2))}
        >
          A−
        </button>
        <output>{size}px</output>
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()} font size`}
          disabled={size >= maxSize}
          onClick={() => onChange(Math.min(maxSize, size + 2))}
        >
          A+
        </button>
      </div>
    </div>
  )
}

function QuizPage() {
  const fileInput = useRef<HTMLInputElement>(null)
  const timerDeadline = useRef<number | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, number | 'unknown'>>({})
  const [stage, setStage] = useState<QuizStage>('upload')
  const [error, setError] = useState('')
  const [fileName, setFileName] = useState('')
  const [pastedJson, setPastedJson] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [timerEnabled, setTimerEnabled] = useState(false)
  const [timePerQuestion, setTimePerQuestion] = useState('30')
  const [timeUnit, setTimeUnit] = useState<'seconds' | 'minutes'>('seconds')
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [didTimeOut, setDidTimeOut] = useState(false)
  const [questionFontSize, setQuestionFontSize] = useState(15)
  const [optionFontSize, setOptionFontSize] = useState(13)

  const loadJson = (jsonText: string, sourceName: string) => {
    setError('')
    try {
      const parsed: unknown = JSON.parse(jsonText)
      const validated = validateQuestions(parsed)
      setQuestions(validated)
      setAnswers({})
      setFileName(sourceName)
      setStage('setup')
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
    timerDeadline.current = null
    setQuestions([])
    setAnswers({})
    setFileName('')
    setError('')
    setPastedJson('')
    setTimeLeft(null)
    setDidTimeOut(false)
    setStage('upload')
    if (fileInput.current) fileInput.current.value = ''
  }

  const numericTimePerQuestion = Number(timePerQuestion)
  const perQuestionSeconds = numericTimePerQuestion * (timeUnit === 'minutes' ? 60 : 1)
  const totalTimeSeconds = perQuestionSeconds * questions.length
  const isTimerDurationValid =
    Number.isSafeInteger(numericTimePerQuestion) &&
    numericTimePerQuestion > 0 &&
    Number.isSafeInteger(totalTimeSeconds) &&
    totalTimeSeconds > 0

  const startQuiz = () => {
    setAnswers({})
    setDidTimeOut(false)
    if (timerEnabled) {
      timerDeadline.current = Date.now() + totalTimeSeconds * 1000
      setTimeLeft(totalTimeSeconds)
    } else {
      timerDeadline.current = null
      setTimeLeft(null)
    }
    setStage('quiz')
  }

  const submitQuiz = () => {
    timerDeadline.current = null
    setTimeLeft(null)
    setStage('review')
  }

  useEffect(() => {
    if (stage !== 'quiz' || timerDeadline.current === null) return

    const updateTimeLeft = () => {
      const deadline = timerDeadline.current
      if (deadline === null) return

      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setTimeLeft(remaining)
      if (remaining === 0) {
        timerDeadline.current = null
        setDidTimeOut(true)
        setStage('review')
      }
    }

    updateTimeLeft()
    const intervalId = window.setInterval(updateTimeLeft, 250)
    return () => window.clearInterval(intervalId)
  }, [stage])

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

        {stage === 'setup' && (
          <section className="setup-view">
            <div className="eyebrow"><span className="eyebrow-line" /> READY WHEN YOU ARE</div>
            <h1>Set up your <span>quiz.</span></h1>
            <p className="intro-copy">Choose whether you want a timer before you begin.</p>

            <div className="setup-file">
              <span className="file-chip"><span aria-hidden="true">▤</span> {fileName}</span>
              <span>{questions.length} {questions.length === 1 ? 'question' : 'questions'}</span>
            </div>

            <div className="timer-settings-card">
              <label className="timer-toggle">
                <input
                  type="checkbox"
                  checked={timerEnabled}
                  onChange={(event) => setTimerEnabled(event.target.checked)}
                />
                <span>
                  <strong>Set a time limit</strong>
                  <small>When time runs out, your answers will be submitted automatically.</small>
                </span>
              </label>

              {timerEnabled ? (
                <div className="timer-controls">
                  <label className="timer-field">
                    <span>Time per question</span>
                    <div className="timer-input-row">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={timePerQuestion}
                        onChange={(event) => setTimePerQuestion(event.target.value)}
                        aria-label="Time per question"
                      />
                      <select
                        value={timeUnit}
                        onChange={(event) => setTimeUnit(event.target.value === 'minutes' ? 'minutes' : 'seconds')}
                        aria-label="Time unit"
                      >
                        <option value="seconds">Seconds</option>
                        <option value="minutes">Minutes</option>
                      </select>
                    </div>
                  </label>
                  <p className="timer-total">
                    Total quiz time: <strong>{isTimerDurationValid ? formatTime(totalTimeSeconds) : '—'}</strong>
                    <span> ({timePerQuestion} {timeUnit} per question × {questions.length} {questions.length === 1 ? 'question' : 'questions'})</span>
                  </p>
                  {!isTimerDurationValid && (
                    <p className="timer-error" role="alert">Enter a whole number greater than zero.</p>
                  )}
                </div>
              ) : (
                <p className="timer-unlimited">No timer — take the quiz at your own pace.</p>
              )}
            </div>

            <div className="setup-actions">
              <button className="text-button" type="button" onClick={startOver}>Choose another file</button>
              <button
                className="primary-button"
                type="button"
                disabled={timerEnabled && !isTimerDurationValid}
                onClick={startQuiz}
              >
                Start quiz <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        )}

        {stage === 'quiz' && (
          <section className="quiz-view">
            <div className="quiz-heading">
              <div>
                <div className="eyebrow"><span className="eyebrow-line" /> YOUR QUIZ</div>
                <h1>Take your <span>time.</span></h1>
                <p className="intro-copy">Choose an answer for each question, or select “I don’t know” if you’re unsure.</p>
              </div>
              <button className="text-button" type="button" onClick={startOver}>Upload another file</button>
            </div>

            <div className="quiz-meta">
              <span className="file-chip"><span aria-hidden="true">▤</span> {fileName}</span>
              <div className="quiz-meta-details">
                <span>{questions.length} {questions.length === 1 ? 'question' : 'questions'}</span>
                {timeLeft !== null && (
                  <span className={`timer-display${timeLeft <= 10 ? ' timer-urgent' : ''}`} role="timer" aria-label={`${timeLeft} seconds remaining`}>
                    <span aria-hidden="true">◷</span> {formatTime(timeLeft)} left
                  </span>
                )}
              </div>
            </div>

            <div className="font-size-toolbar" role="group" aria-label="Text size controls">
              <FontSizeControl
                label="Question"
                size={questionFontSize}
                minSize={13}
                maxSize={27}
                onChange={setQuestionFontSize}
              />
              <FontSizeControl
                label="Options"
                size={optionFontSize}
                minSize={11}
                maxSize={23}
                onChange={setOptionFontSize}
              />
            </div>

            <div className="question-list">
              {questions.map((question, index) => {
                const questionKey = String(question.id)
                return (
                  <fieldset className="question-card" key={questionKey}>
                    <legend className="question-title">
                      <span className="question-number">{String(index + 1).padStart(2, '0')}</span>
                      <span style={{ fontSize: questionFontSize }}>{question.question}</span>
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
                          <span style={{ fontSize: optionFontSize }}>{option}</span>
                        </label>
                      ))}
                      <label className={`option-row${answers[questionKey] === 'unknown' ? ' selected' : ''}`} key="unknown">
                        <input
                          type="radio"
                          name={`question-${questionKey}`}
                          value="unknown"
                          checked={answers[questionKey] === 'unknown'}
                          onChange={() => setAnswers((current) => ({ ...current, [questionKey]: 'unknown' }))}
                        />
                        <span className="custom-radio" aria-hidden="true" />
                        <span style={{ fontSize: optionFontSize }}>I don’t know</span>
                      </label>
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
                onClick={submitQuiz}
              >
                Submit answers <span aria-hidden="true">→</span>
              </button>
            </div>
            {answeredCount !== questions.length && (
              <p className="submit-hint">You can submit now; unanswered questions will be marked as not answered.</p>
            )}
          </section>
        )}

        {stage === 'review' && (
          <section className="review-view">
            <div className="eyebrow"><span className="eyebrow-line" /> QUIZ COMPLETE</div>
            <h1>Here’s how you <span>did.</span></h1>
            <p className="intro-copy">
              {didTimeOut
                ? 'Time ran out, so your answers were submitted automatically. Review each answer below.'
                : 'A little progress is still progress. Review each answer below.'}
            </p>

            <div className="score-card">
              <div className="score-number">{correctCount}<span>/{questions.length}</span></div>
              <div className="score-copy">
                <strong>{correctCount === questions.length ? 'Perfect score!' : `${Math.round((correctCount / questions.length) * 100)}% correct`}</strong>
                <span>{correctCount === questions.length ? 'You got every question right.' : `${correctCount} ${correctCount === 1 ? 'answer' : 'answers'} correct out of ${questions.length}.`}</span>
              </div>
              <div className="score-badge" aria-hidden="true">✓</div>
            </div>

            <div className="font-size-toolbar" role="group" aria-label="Review text size controls">
              <FontSizeControl
                label="Question"
                size={questionFontSize}
                minSize={13}
                maxSize={27}
                onChange={setQuestionFontSize}
              />
              <FontSizeControl
                label="Options"
                size={optionFontSize}
                minSize={11}
                maxSize={23}
                onChange={setOptionFontSize}
              />
            </div>

            <div className="review-list">
              {questions.map((question, index) => {
                const selectedAnswer = answers[String(question.id)]
                const isCorrect = selectedAnswer === question.correctAnswer
                return (
                  <article className={`review-card ${isCorrect ? 'review-correct' : 'review-incorrect'}`} key={String(question.id)}>
                    <div className="review-question">
                      <span className="question-number">{String(index + 1).padStart(2, '0')}</span>
                      <h2 style={{ fontSize: questionFontSize }}>{question.question}</h2>
                      <span className={`result-pill ${isCorrect ? 'pill-correct' : 'pill-incorrect'}`}>
                        {isCorrect ? 'Correct' : 'Review'}
                      </span>
                    </div>
                    <div className="review-options">
                      {question.options.map((option, optionIndex) => {
                        const selected = selectedAnswer === optionIndex
                        const correct = question.correctAnswer === optionIndex
                        return (
                          <div
                            className={`review-option${correct ? ' review-option-correct' : ''}${selected ? ' review-option-selected' : ''}${selected && !correct ? ' review-option-wrong' : ''}`}
                            key={`${optionIndex}-${option}`}
                          >
                            <span className="review-option-index">{String.fromCharCode(65 + optionIndex)}</span>
                            <span className="review-option-text" style={{ fontSize: optionFontSize }}>{option}</span>
                            {selected && correct && <span className="review-option-label">Your answer · Correct</span>}
                            {selected && !correct && <span className="review-option-label">Your answer</span>}
                            {!selected && correct && <span className="review-option-label">Correct answer</span>}
                          </div>
                        )
                      })}
                      {selectedAnswer === 'unknown' && (
                        <div className="review-option review-option-wrong review-option-selected">
                          <span className="review-option-index">?</span>
                          <span className="review-option-text" style={{ fontSize: optionFontSize }}>I don’t know</span>
                          <span className="review-option-label">Your answer</span>
                        </div>
                      )}
                      {selectedAnswer === undefined && <p className="review-unanswered">Not answered</p>}
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="review-actions">
              <button className="secondary-button" type="button" onClick={() => {
                startQuiz()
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
