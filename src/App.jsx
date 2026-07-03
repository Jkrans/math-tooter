import { useState, useEffect, useCallback, useRef } from 'react';
import { playFart, unlockAudio } from './farts.js';
import styles from './App.module.css';

// ── Helpers ──────────────────────────────────────────────────────────────────
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateQuestion(selected) {
  let a, b;
  if (selected === 'all') {
    a = randInt(1, 12);
    b = randInt(1, 12);
  } else {
    const n = Number(selected);
    if (Math.random() > 0.5) { a = n; b = randInt(1, 12); }
    else { a = randInt(1, 12); b = n; }
  }
  return { a, b, answer: a * b };
}

function getGrade(correct, total) {
  const pct = correct / total;
  if (pct === 1)   return { letter: 'A+', msg: 'Perfect score! 🏆', color: '#3B6D11' };
  if (pct >= 0.9)  return { letter: 'A',  msg: 'Amazing work! 🎉',  color: '#3B6D11' };
  if (pct >= 0.8)  return { letter: 'B',  msg: 'Great job! 💨',     color: '#534AB7' };
  if (pct >= 0.7)  return { letter: 'C',  msg: 'Not bad! Keep going!', color: '#B87A00' };
  if (pct >= 0.6)  return { letter: 'D',  msg: 'Keep practicing! 💪', color: '#C05000' };
  return                  { letter: 'F',  msg: 'Let\'s try again! 😅', color: '#A32D2D' };
}

// ── Logo ─────────────────────────────────────────────────────────────────────
function Logo() {
  return (
    <div className={styles.logoWrap}>
      <svg width="100%" viewBox="0 0 380 160" role="img" xmlns="http://www.w3.org/2000/svg" aria-label="Math Tooter logo">
        <rect x="0" y="0" width="380" height="160" rx="20" fill="#3C3489"/>
        <text x="30" y="75" fontFamily="'Fredoka One', cursive" fontSize="52" fontWeight="400" fill="#EEEDFE" letterSpacing="0">Math</text>
        <text x="30" y="132" fontFamily="'Fredoka One', cursive" fontSize="52" fontWeight="400" fill="#FAC775" letterSpacing="0">Tooter</text>
        <image href="/img/MrToot.png" x="160" y="-30" width="240" height="240" preserveAspectRatio="xMidYMid meet"/>
      </svg>
    </div>
  );
}

// ── Setup Screen ──────────────────────────────────────────────────────────────
function SetupScreen({ onStart }) {
  const [questionCount, setQuestionCount] = useState(null);
  const [selectedNum, setSelectedNum]     = useState(null);

  const canStart = questionCount && selectedNum;

  return (
    <div className={styles.setupScreen}>
      <div className={styles.setupSection}>
        <p className={styles.setupLabel}>How many questions?</p>
        <div className={styles.countGrid}>
          {[10, 20].map(n => (
            <button
              key={n}
              className={`${styles.countBtn} ${questionCount === n ? styles.countBtnActive : ''}`}
              onClick={() => setQuestionCount(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.setupSection}>
        <p className={styles.setupLabel}>Which times table?</p>
        <div className={styles.numGrid}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map(n => (
            <button
              key={n}
              className={`${styles.numBtn} ${selectedNum === String(n) ? styles.numBtnActive : ''}`}
              onClick={() => setSelectedNum(String(n))}
            >
              {n}
            </button>
          ))}
          <button
            className={`${styles.numBtn} ${styles.numBtnAll} ${selectedNum === 'all' ? styles.numBtnActive : ''}`}
            onClick={() => setSelectedNum('all')}
          >
            All
          </button>
        </div>
      </div>

      <button
        className={`${styles.actionBtn} ${styles.checkBtn} ${!canStart ? styles.checkBtnDisabled : ''}`}
        onClick={() => canStart && onStart(questionCount, selectedNum)}
        disabled={!canStart}
      >
        Let's go! 💨
      </button>
    </div>
  );
}

// ── Progress Bar ──────────────────────────────────────────────────────────────
function ProgressBar({ current, total }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div className={styles.progressWrap}>
      <div className={styles.progressTrack}>
        <div className={styles.progressFill} style={{ width: `${pct}%` }} />
      </div>
      <span className={styles.progressLabel}>{current} / {total}</span>
    </div>
  );
}

// ── Question Card ─────────────────────────────────────────────────────────────
function QuestionCard({ question, inputVal, status }) {
  return (
    <div className={styles.questionCard}>
      <div className={styles.questionText}>
        {question.a} × {question.b} =
      </div>
      <div className={`${styles.answerDisplay} ${status ? styles[`answer_${status}`] : ''}`}>
        {inputVal || '?'}
      </div>
    </div>
  );
}

// ── Feedback ──────────────────────────────────────────────────────────────────
function Feedback({ status, message }) {
  if (!message) return <div className={styles.feedbackPlaceholder} />;
  return (
    <div className={`${styles.feedback} ${styles[`feedback_${status}`]}`} role="alert" aria-live="polite">
      {message}
    </div>
  );
}

// ── Keypad ────────────────────────────────────────────────────────────────────
const KEYS = ['1','2','3','4','5','6','7','8','9','⌫','0','✓'];

function Keypad({ onKey, disabled }) {
  return (
    <div className={styles.keypad} role="group" aria-label="Number pad">
      {KEYS.map(k => (
        <button
          key={k}
          className={`${styles.key} ${k === '⌫' ? styles.keyDel : ''} ${k === '✓' ? styles.keyCheck : ''}`}
          onClick={() => onKey(k)}
          disabled={disabled}
          aria-label={k === '⌫' ? 'Backspace' : k === '✓' ? 'Check answer' : k}
        >
          {k}
        </button>
      ))}
    </div>
  );
}

// ── Results Screen ────────────────────────────────────────────────────────────
function ResultsScreen({ correct, total, onTryAgain }) {
  const grade = getGrade(correct, total);
  const pct   = Math.round((correct / total) * 100);

  return (
    <div className={styles.resultsScreen}>
      <div className={styles.resultsPoop}>💩</div>
      <div className={styles.resultsGrade} style={{ color: grade.color }}>{grade.letter}</div>
      <div className={styles.resultsMsg}>{grade.msg}</div>
      <div className={styles.resultsScore}>
        {correct} out of {total} correct ({pct}%)
      </div>
      <button className={`${styles.actionBtn} ${styles.checkBtn}`} onClick={onTryAgain}>
        Try again 💨
      </button>
    </div>
  );
}

// ── Floating Emojis ───────────────────────────────────────────────────────────
function FloatingEmojis({ clouds }) {
  return (
    <div className={styles.cloudLayer} aria-hidden="true">
      {clouds.map(c => (
        <span key={c.id} className={styles.cloud} style={{ left: c.x, top: c.y }}>
          {c.emoji}
        </span>
      ))}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
const CORRECT_EMOJIS = ['💨','🤣','💨','🌬️','😄','🎉','💨','👏','💩'];
const WRONG_EMOJIS   = ['💀','❌','😬','🙈','😅','🤔'];

// screen: 'setup' | 'game' | 'results'
export default function App() {
  const [screen, setScreen]       = useState('setup');
  const [totalQ, setTotalQ]       = useState(10);
  const [selected, setSelected]   = useState(null);
  const [question, setQuestion]   = useState(null);
  const [inputVal, setInputVal]   = useState('');
  const [status, setStatus]       = useState(null);
  const [feedback, setFeedback]   = useState('');
  const [answered, setAnswered]   = useState(false);
  const [correct, setCorrect]     = useState(0);
  const [qNum, setQNum]           = useState(0); // questions answered so far
  const [streak, setStreak]       = useState(0);
  const [clouds, setClouds]       = useState([]);
  const cloudId   = useRef(0);
  const streakRef = useRef(0);

  useEffect(() => {
    const unlock = () => { unlockAudio(); document.removeEventListener('touchstart', unlock); };
    document.addEventListener('touchstart', unlock, { passive: true });
    return () => document.removeEventListener('touchstart', unlock);
  }, []);

  const spawnCloud = useCallback((isCorrect) => {
    const pool = isCorrect ? CORRECT_EMOJIS : WRONG_EMOJIS;
    const emoji = pool[Math.floor(Math.random() * pool.length)];
    const id = ++cloudId.current;
    const x = 20 + Math.random() * (window.innerWidth - 60);
    const y = 100 + Math.random() * (window.innerHeight * 0.4);
    setClouds(prev => [...prev, { id, emoji, x, y }]);
    setTimeout(() => setClouds(prev => prev.filter(c => c.id !== id)), 1400);
  }, []);

  const handleStart = (count, num) => {
    setTotalQ(count);
    setSelected(num);
    setCorrect(0);
    setQNum(0);
    streakRef.current = 0;
    setStreak(0);
    setQuestion(generateQuestion(num));
    setInputVal('');
    setStatus(null);
    setFeedback('');
    setAnswered(false);
    setScreen('game');
  };

  const handleCheck = useCallback(() => {
  if (answered || !inputVal || !question) return;
  setAnswered(true);
  const guess     = parseInt(inputVal, 10);
  const isCorrect = guess === question.answer;
  const nextQNum  = qNum + 1;

  if (isCorrect) {
    const newStreak = streakRef.current + 1;
    streakRef.current = newStreak;
    setStreak(newStreak);
    setStatus('correct');
    setCorrect(prev => prev + 1);
    setFeedback(newStreak >= 3 ? `${newStreak} in a row! 🔥` : newStreak > 1 ? `Nice! ${newStreak} in a row! 💨` : 'Correct! 💨');
    playFart();
    spawnCloud(true);
  } else {
    streakRef.current = 0;
    setStreak(0);
    setStatus('wrong');
    setFeedback(`Nope — ${question.a} × ${question.b} = ${question.answer}`);
    spawnCloud(false);
  }

  setQNum(nextQNum);

  // Auto-advance after delay
  setTimeout(() => {
    if (nextQNum >= totalQ) {
      setScreen('results');
    } else {
      setQuestion(generateQuestion(selected));
      setInputVal('');
      setStatus(null);
      setFeedback('');
      setAnswered(false);
    }
  }, 1500);

}, [answered, inputVal, question, qNum, spawnCloud, totalQ, selected]);

  const handleNext = useCallback(() => {
    if (qNum >= totalQ) {
      setScreen('results');
      return;
    }
    setQuestion(generateQuestion(selected));
    setInputVal('');
    setStatus(null);
    setFeedback('');
    setAnswered(false);
  }, [qNum, totalQ, selected]);

  const handleKey = useCallback((k) => {
    if (k === '⌫') { setInputVal(v => v.slice(0, -1)); return; }
    if (k === '✓') { handleCheck(); return; }
    if (!answered) setInputVal(v => v.length >= 3 ? v : v + k);
  }, [answered, handleCheck]);

  useEffect(() => {
    const onKey = (e) => {
      if (screen !== 'game') return;
      if (e.key >= '0' && e.key <= '9') handleKey(e.key);
      else if (e.key === 'Backspace') handleKey('⌫');
      else if (e.key === 'Enter') {
        if (answered) handleNext();
        else handleCheck();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleKey, handleCheck, handleNext, answered, screen]);

  return (
    <div className={styles.app}>
      <FloatingEmojis clouds={clouds} />
      <main className={styles.main}>
        <Logo />

        {screen === 'setup' && (
          <SetupScreen onStart={handleStart} />
        )}

        {screen === 'game' && question && (
          <>
            <ProgressBar current={qNum} total={totalQ} />
            <QuestionCard question={question} inputVal={inputVal} status={status} />
            <Feedback status={status} message={feedback} />
            <Keypad onKey={handleKey} disabled={answered} />

            <button
              className={`${styles.actionBtn} ${styles.checkBtn} ${!inputVal ? styles.checkBtnDisabled : ''}`}
              onClick={handleCheck}
              disabled={!inputVal}
>
              Check answer
            </button>
          </>
        )}

        {screen === 'results' && (
          <ResultsScreen
            correct={correct}
            total={totalQ}
            onTryAgain={() => setScreen('setup')}
          />
        )}
      </main>
    </div>
  );
}