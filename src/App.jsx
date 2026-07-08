import { useState, useEffect, useCallback, useRef } from 'react';
import { playFart, unlockAudio } from './farts.js';
import styles from './App.module.css';

// ── Helpers ──────────────────────────────────────────────────────────────────
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Build a queue of unique questions for the selected tables, capped at `count`
function buildQueue(tables, count) {
  const all = tables.includes('all')
    ? Array.from({ length: 12 }, (_, i) => i + 1)
    : tables.map(Number);

  // Generate all unique pairs
  const pairs = [];
  for (const n of all) {
    for (let m = 1; m <= 12; m++) {
      pairs.push({ a: n, b: m, answer: n * m });
    }
  }

  const shuffled = shuffle(pairs);
  // Deduplicate by answer pair (treat 3×4 and 4×3 as same if both tables selected)
  const seen = new Set();
  const unique = [];
  for (const q of shuffled) {
    const key = `${Math.min(q.a,q.b)}_${Math.max(q.a,q.b)}`;
    if (!seen.has(key)) { seen.add(key); unique.push(q); }
  }

  return unique.slice(0, count);
}

function getGrade(correct, total) {
  const pct = correct / total;
  if (pct === 1)   return { letter: 'A+', msg: 'Perfect score! 🏆', color: '#3B6D11' };
  if (pct >= 0.9)  return { letter: 'A',  msg: 'Amazing work! 🎉',  color: '#3B6D11' };
  if (pct >= 0.8)  return { letter: 'B',  msg: 'Great job! 💨',     color: '#534AB7' };
  if (pct >= 0.7)  return { letter: 'C',  msg: 'Not bad! Keep going!', color: '#B87A00' };
  if (pct >= 0.6)  return { letter: 'D',  msg: 'Keep practicing! 💪', color: '#C05000' };
  return                  { letter: 'F',  msg: "Let's try again! 😅", color: '#A32D2D' };
}

// ── Logo ─────────────────────────────────────────────────────────────────────
function Logo() {
  return (
    <div className={styles.logoWrap}>
      <svg width="100%" viewBox="0 0 380 160" role="img" xmlns="http://www.w3.org/2000/svg" aria-label="Math Tooter logo">
        <rect x="0" y="0" width="380" height="160" rx="20" fill="#3C3489"/>
        <text x="30" y="75" fontFamily="'Fredoka One', cursive" fontSize="52" fontWeight="400" fill="#EEEDFE" letterSpacing="0">Math</text>
        <text x="30" y="132" fontFamily="'Fredoka One', cursive" fontSize="52" fontWeight="400" fill="#FAC775" letterSpacing="0">Tooter</text>
        <image href="/img/MrToot.png" x="175" y="-20" width="220" height="220" preserveAspectRatio="xMidYMid meet"></image>      </svg>
    </div>
  );
}

// ── Setup Screen ──────────────────────────────────────────────────────────────
function SetupScreen({ onStart }) {
  const [questionCount, setQuestionCount] = useState(null);
  const [selectedNums, setSelectedNums]   = useState([]); // array of strings

  const toggleNum = (n) => {
    if (n === 'all') {
      setSelectedNums(['all']);
      return;
    }
    setSelectedNums(prev => {
      const without = prev.filter(x => x !== 'all'); // clear All if individual picked
      return without.includes(n)
        ? without.filter(x => x !== n)
        : [...without, n];
    });
  };

  const isActive = (n) => selectedNums.includes(n);
  const canStart = questionCount && selectedNums.length > 0;

  const selectionLabel = () => {
    if (selectedNums.includes('all')) return 'All tables';
    if (selectedNums.length === 0) return null;
    return selectedNums.map(Number).sort((a,b) => a-b).join(', ') + 's';
  };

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
        <p className={styles.setupLabel}>Which times tables? <span className={styles.multiHint}>(pick one or more)</span></p>
        <div className={styles.numGrid}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map(n => (
            <button
              key={n}
              className={`${styles.numBtn} ${isActive(String(n)) ? styles.numBtnActive : ''}`}
              onClick={() => toggleNum(String(n))}
              aria-pressed={isActive(String(n))}
            >
              {n}
            </button>
          ))}
          <button
            className={`${styles.numBtn} ${styles.numBtnAll} ${isActive('all') ? styles.numBtnActive : ''}`}
            onClick={() => toggleNum('all')}
            aria-pressed={isActive('all')}
          >
            All
          </button>
        </div>
        {selectionLabel() && (
          <p className={styles.selectionSummary}>Selected: <strong>{selectionLabel()}</strong></p>
        )}
      </div>

      <button
        className={`${styles.actionBtn} ${styles.checkBtn} ${!canStart ? styles.checkBtnDisabled : ''}`}
        onClick={() => canStart && onStart(questionCount, selectedNums)}
        disabled={!canStart}
      >
        Let's go! 💨
      </button>
    </div>
  );
}

// ── Progress Bar ──────────────────────────────────────────────────────────────
// Shows main progress in purple, retry segment in orange
function ProgressBar({ answered, total, retryTotal, retryAnswered, isRetry }) {
  const mainPct  = Math.min(100, Math.round((Math.min(answered, total) / total) * 100));
  const retryPct = retryTotal > 0
    ? Math.round((retryAnswered / retryTotal) * 100)
    : 0;

  return (
    <div className={styles.progressWrap}>
      <div className={styles.progressBars}>
        {/* Main bar */}
        <div className={styles.progressTrack}>
          <div className={styles.progressFill} style={{ width: `${mainPct}%` }} />
        </div>
        {/* Retry bar — only shown when there are missed questions */}
        {retryTotal > 0 && (
          <div className={`${styles.progressTrack} ${styles.progressTrackRetry}`}>
            <div className={styles.progressFillRetry} style={{ width: `${retryPct}%` }} />
          </div>
        )}
      </div>
      <span className={styles.progressLabel}>
        {isRetry
          ? <span className={styles.retryLabel}>Retry {retryAnswered}/{retryTotal} 🔁</span>
          : <>{Math.min(answered, total)}/{total}{retryTotal > 0 ? <span className={styles.retryBadge}> +{retryTotal - retryAnswered} retry</span> : null}</>
        }
      </span>
    </div>
  );
}

// ── Question Card ─────────────────────────────────────────────────────────────
function QuestionCard({ question, inputVal, status, isRetry }) {
  return (
    <div className={`${styles.questionCard} ${isRetry ? styles.questionCardRetry : ''}`}>
      {isRetry && <div className={styles.retryTag}>Try again 🔁</div>}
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
function ResultsScreen({ correct, total, retryCorrect, retryTotal, onTryAgain }) {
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
      {retryTotal > 0 && (
        <div className={styles.resultsBreakdown}>
          <span>First try: {correct}/{total}</span>
          <span>Retries: {retryCorrect}/{retryTotal}</span>
        </div>
      )}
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
const WRONG_EMOJIS   = ['💀','❌','😬','🙈','💩','😅','🤔'];

export default function App() {
  const [screen, setScreen]           = useState('setup');

  // Question queues
  const queueRef      = useRef([]);  // main queue
  const retryQueueRef = useRef([]);  // missed questions
  const retryModeRef  = useRef(false);

  const [question, setQuestion]       = useState(null);
  const [inputVal, setInputVal]       = useState('');
  const [status, setStatus]           = useState(null);
  const [feedback, setFeedback]       = useState('');
  const [answered, setAnswered]       = useState(false);
  const [isRetry, setIsRetry]         = useState(false);

  // Counters
  const [totalQ, setTotalQ]           = useState(10);
  const [mainAnswered, setMainAnswered] = useState(0);
  const [correct, setCorrect]         = useState(0);
  const [retryQueue, setRetryQueue]   = useState([]); // for display
  const [retryAnswered, setRetryAnswered] = useState(0);
  const [retryCorrect, setRetryCorrect]   = useState(0);

  const [streak, setStreak]           = useState(0);
  const [clouds, setClouds]           = useState([]);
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

  const loadNextQuestion = useCallback(() => {
    if (!retryModeRef.current) {
      // Still in main queue
      if (queueRef.current.length > 0) {
        setQuestion(queueRef.current.shift());
        setIsRetry(false);
        return;
      }
      // Main queue exhausted — move to retry if any
      if (retryQueueRef.current.length > 0) {
        retryModeRef.current = true;
        setQuestion(retryQueueRef.current.shift());
        setIsRetry(true);
        return;
      }
    } else {
      // In retry mode
      if (retryQueueRef.current.length > 0) {
        setQuestion(retryQueueRef.current.shift());
        setIsRetry(true);
        return;
      }
    }
    // All done
    setScreen('results');
  }, []);

  const handleStart = (count, tables) => {
    const queue = buildQueue(tables, count);
    queueRef.current      = queue.slice(1); // first question loaded immediately
    retryQueueRef.current = [];
    retryModeRef.current  = false;

    setTotalQ(count);
    setMainAnswered(0);
    setCorrect(0);
    setRetryQueue([]);
    setRetryAnswered(0);
    setRetryCorrect(0);
    streakRef.current = 0;
    setStreak(0);

    setQuestion(queue[0]);
    setInputVal('');
    setStatus(null);
    setFeedback('');
    setAnswered(false);
    setIsRetry(false);
    setScreen('game');
  };

  const handleCheck = useCallback(() => {
    if (answered || !inputVal || !question) return;
    setAnswered(true);
    const guess     = parseInt(inputVal, 10);
    const isCorrect = guess === question.answer;

    if (isCorrect) {
      const newStreak = streakRef.current + 1;
      streakRef.current = newStreak;
      setStreak(newStreak);
      setStatus('correct');
      setFeedback(newStreak >= 3 ? `${newStreak} in a row! 🔥` : newStreak > 1 ? `Nice! ${newStreak} in a row! 💨` : 'Correct! 💨');
      playFart();
      spawnCloud(true);
      if (isRetry) {
        setRetryCorrect(prev => prev + 1);
      } else {
        setCorrect(prev => prev + 1);
      }
    } else {
      streakRef.current = 0;
      setStreak(0);
      setStatus('wrong');
      setFeedback(`Nope — ${question.a} × ${question.b} = ${question.answer}`);
      spawnCloud(false);
      // Add to retry queue
      retryQueueRef.current.push(question);
      setRetryQueue(prev => [...prev, question]);
    }

    if (isRetry) {
      setRetryAnswered(prev => prev + 1);
    } else {
      setMainAnswered(prev => prev + 1);
    }

    setTimeout(() => {
      setInputVal('');
      setStatus(null);
      setFeedback('');
      setAnswered(false);
      loadNextQuestion();
    }, 1500);

  }, [answered, inputVal, question, isRetry, spawnCloud, loadNextQuestion]);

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
      else if (e.key === 'Enter' && !answered) handleCheck();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleKey, handleCheck, answered, screen]);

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
            <ProgressBar
              answered={mainAnswered}
              total={totalQ}
              retryTotal={retryQueue.length}
              retryAnswered={retryAnswered}
              isRetry={isRetry}
            />
            <QuestionCard question={question} inputVal={inputVal} status={status} isRetry={isRetry} />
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
            retryCorrect={retryCorrect}
            retryTotal={retryQueue.length}
            onTryAgain={() => setScreen('setup')}
          />
        )}
      </main>
    </div>
  );
}