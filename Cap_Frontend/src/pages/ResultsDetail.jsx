import { useRef, useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import RadarChart from '../components/RadarChart'
import ComparisonChart from '../components/ComparisonChart'
import ScoreTrendChart from '../components/ScoreTrendChart'
import styles from '../styles/ResultsDetail.module.css'
import { getHistory, getVideoUrl } from '../lib/api'

function AudioPlayer({ src }) {
  const audioRef  = useRef(null)
  const [playing, setPlaying]   = useState(false)
  const [current, setCurrent]   = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    const onTime = () => setCurrent(el.currentTime)
    const onMeta = () => setDuration(el.duration || 0)
    const onEnd  = () => setPlaying(false)
    el.addEventListener('timeupdate', onTime)
    el.addEventListener('loadedmetadata', onMeta)
    el.addEventListener('ended', onEnd)
    return () => {
      el.removeEventListener('timeupdate', onTime)
      el.removeEventListener('loadedmetadata', onMeta)
      el.removeEventListener('ended', onEnd)
    }
  }, [])

  const toggle = () => {
    const el = audioRef.current
    if (!el) return
    if (playing) { el.pause(); setPlaying(false) }
    else         { el.play();  setPlaying(true)  }
  }

  const seek = (e) => {
    const el = audioRef.current
    if (!el || !duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    el.currentTime = ((e.clientX - rect.left) / rect.width) * duration
  }

  const fmt = (s) => {
    const m = Math.floor(s / 60), sec = Math.floor(s % 60)
    return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
  }

  const pct = duration ? (current / duration) * 100 : 0

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', marginTop: 4 }}>
      <audio ref={audioRef} preload="metadata" src={src} />
      <button onClick={toggle} style={{
        width: 28, height: 28, borderRadius: '50%', border: 'none',
        background: '#50eba0', color: '#fff', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, fontSize: 11,
      }}>
        {playing ? '⏸' : '▶'}
      </button>
      <div onClick={seek} style={{
        flex: 1, height: 4, background: '#ddd', borderRadius: 2,
        cursor: 'pointer', position: 'relative',
      }}>
        <div style={{
          width: `${pct}%`, height: '100%',
          background: 'linear-gradient(90deg, #50eba0, #5BB8F5)',
          borderRadius: 2, transition: 'width 0.1s linear',
        }} />
      </div>
      <span style={{ fontSize: 12, color: '#aaa', flexShrink: 0, minWidth: 36 }}>
        {fmt(current)}
      </span>
    </div>
  )
}

function VideoWithTimeline({ src, markers, videoRef }) {
  const [duration, setDuration] = useState(0)
  const [current, setCurrent]   = useState(0)
  const [playing, setPlaying]   = useState(false)

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    const onTime  = () => setCurrent(el.currentTime)
    const onMeta  = () => setDuration(el.duration || 0)
    const onPlay  = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    el.addEventListener('timeupdate', onTime)
    el.addEventListener('loadedmetadata', onMeta)
    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onPause)
    return () => {
      el.removeEventListener('timeupdate', onTime)
      el.removeEventListener('loadedmetadata', onMeta)
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onPause)
    }
  }, [])

  const seekTo = (t) => {
    const el = videoRef.current
    if (!el) return
    el.currentTime = t
    el.play()
  }

  const toggle = () => {
    const el = videoRef.current
    if (!el) return
    if (playing) el.pause()
    else         el.play()
  }

  const seekClick = (e) => {
    if (!duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    seekTo(ratio * duration)
  }

  const pct = duration ? (current / duration) * 100 : 0

  return (
    <div>
      <video
        ref={videoRef}
        src={src}
        controls
        style={{ width: '100%', maxHeight: 480, borderRadius: 12, background: '#000', display: 'block' }}
      />

      {duration > 0 && markers.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <button onClick={toggle} style={{
            width: 28, height: 28, borderRadius: '50%', border: 'none',
            background: '#5BB8F5', color: '#fff', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, fontSize: 11,
          }}>
            {playing ? '⏸' : '▶'}
          </button>

          <div
            onClick={seekClick}
            style={{
              position: 'relative', flex: 1, height: 10, background: '#eee',
              borderRadius: 5, cursor: 'pointer',
            }}
          >
            <div style={{
              position: 'absolute', left: 0, top: 0, bottom: 0,
              width: `${pct}%`, background: '#5BB8F5', borderRadius: 5,
            }} />
            {markers.map((m, i) => (
              <div
                key={i}
                onClick={(e) => { e.stopPropagation(); seekTo(m.t) }}
                title={`${m.label} — ${formatTime(m.t)}`}
                style={{
                  position: 'absolute', left: `${(m.t / duration) * 100}%`, top: -3,
                  width: 4, height: 16, background: m.color, borderRadius: 2,
                  cursor: 'pointer', transform: 'translateX(-50%)',
                }}
              />
            ))}
          </div>

          <span style={{ fontSize: 13, color: '#888', flexShrink: 0, minWidth: 90, textAlign: 'right' }}>
            {formatTime(current)} / {formatTime(duration)}
          </span>
        </div>
      )}
    </div>
  )
}

function PanelLogo() {
  const navigate = useNavigate()
  return (
    <button
      onClick={() => navigate('/')}
      aria-label="홈으로 이동"
      style={{
        background: 'none', border: 'none', padding: '0 0 4px',
        cursor: 'pointer', display: 'flex', alignItems: 'center',
      }}
    >
      <img src="/logo.png" alt="PreView" style={{ height: 40, width: 'auto', objectFit: 'contain' }} />
    </button>
  )
}

const SCORE_LABELS = [
  { key: '발화속도',   label: '발화 속도',    color: '#50eba0' },
  { key: '음성명확성', label: '음성 명확성',  color: '#5BB8F5' },
  { key: '유창성침묵', label: '유창성·침묵',  color: '#50eba0' },
  { key: '습관어',     label: '습관어',       color: '#5BB8F5' },
  { key: '시선처리',   label: '시선 처리',    color: '#50eba0' },
  { key: '표정안정성', label: '표정 안정성',  color: '#5BB8F5' },
  { key: '자세안정성', label: '자세 안정성',  color: '#50eba0' },
]

function getOverallScore(record) {
  const scores = record?.scores || {}
  const values = SCORE_LABELS
    .map(({ key }) => scores[key])
    .filter(value => typeof value === 'number' && Number.isFinite(value))
  if (!values.length) return null
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

function getGrade(score) {
  if (score == null) return { text: '대기 중', color: '#aaa' }
  if (score >= 90)   return { text: '매우 우수', color: '#50eba0' }
  if (score >= 75)   return { text: '우수',     color: '#5BB8F5' }
  if (score >= 60)   return { text: '보통',     color: '#f5b942' }
  return                    { text: '개선 필요', color: '#f07070' }
}

function formatTime(sec) {
  if (sec == null) return '--:--'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// ── 문장 단위 감점 이벤트 그룹핑 ────────────────────────────────────────────

function groupSpeechEvents(events, gapSec = 5.0) {
  if (!events.length) return []
  const sorted = [...events].sort((a, b) => (a.startSec ?? 0) - (b.startSec ?? 0))
  const groups = []
  let cur = {
    descs: [sorted[0].desc],
    timestamp: sorted[0].timestamp,
    startSec: sorted[0].startSec,
    endSec: sorted[0].endSec,
  }
  for (let i = 1; i < sorted.length; i++) {
    const d = sorted[i]
    if ((d.startSec ?? 0) - (cur.endSec ?? 0) <= gapSec) {
      cur.descs.push(d.desc)
      cur.endSec = Math.max(cur.endSec ?? 0, d.endSec ?? 0)
    } else {
      groups.push(cur)
      cur = { descs: [d.desc], timestamp: d.timestamp, startSec: d.startSec, endSec: d.endSec }
    }
  }
  groups.push(cur)
  return groups
}

// ── 오디오 클립 재생 가능한 감점 구간 카드 (문장 단위) ───────────────────────

function summarizeDescs(descs) {
  const counts = {}
  for (const d of descs) counts[d] = (counts[d] || 0) + 1
  return Object.entries(counts)
    .map(([text, cnt]) => cnt > 1 ? text.replace(' 감지', ` ${cnt}회 감지`) : text)
    .join(' · ')
}

function AudioClipCard({ timestamp, descs, jobId, startSec, endSec }) {
  const clipUrl = jobId != null && startSec != null && endSec != null
    ? `/api/audio-clip/${jobId}?start=${startSec.toFixed(2)}&end=${endSec.toFixed(2)}`
    : null

  return (
    <div className={styles.clipItem}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className={styles.timestamp}>{timestamp}</span>
        <svg viewBox="0 0 48 16" fill="none" style={{ width: 36, flexShrink: 0 }}>
          <rect x="0"  y="6" width="2" height="4"  rx="1" fill="#50eba0"/>
          <rect x="4"  y="3" width="2" height="10" rx="1" fill="#50eba0"/>
          <rect x="8"  y="1" width="2" height="14" rx="1" fill="#5BB8F5"/>
          <rect x="12" y="4" width="2" height="8"  rx="1" fill="#50eba0"/>
          <rect x="16" y="2" width="2" height="12" rx="1" fill="#5BB8F5"/>
          <rect x="20" y="5" width="2" height="6"  rx="1" fill="#50eba0"/>
          <rect x="24" y="3" width="2" height="10" rx="1" fill="#5BB8F5"/>
          <rect x="28" y="6" width="2" height="4"  rx="1" fill="#50eba0"/>
          <rect x="32" y="4" width="2" height="8"  rx="1" fill="#5BB8F5"/>
          <rect x="36" y="2" width="2" height="12" rx="1" fill="#50eba0"/>
          <rect x="40" y="5" width="2" height="6"  rx="1" fill="#5BB8F5"/>
          <rect x="44" y="3" width="2" height="10" rx="1" fill="#50eba0"/>
        </svg>
        <span className={styles.clipDesc}>{summarizeDescs(descs)}</span>
      </div>
      {clipUrl && <AudioPlayer src={clipUrl} />}
    </div>
  )
}

const REFERENCE_LABELS = {
  expression: '표정',
  gaze: '시선',
  posture: '자세',
}

function representativeProblems(group, deductions) {
  const sorted = [...deductions].sort((a, b) => {
    if (group === 'posture') return (b.confidence ?? 0) - (a.confidence ?? 0)
    return ((b.end ?? b.start) - b.start) - ((a.end ?? a.start) - a.start)
  })
  const selected = []
  for (const item of sorted) {
    const t = group === 'posture'
      ? (item.sec ?? 0)
      : ((item.start ?? 0) + (item.end ?? item.start ?? 0)) / 2
    if (selected.every(existing => Math.abs(existing.t - t) >= 1.5)) selected.push({ ...item, t })
    if (selected.length === 2) break
  }
  return selected
}

function ReferenceComparison({ jobId, group, deductions }) {
  const [open, setOpen] = useState(false)
  const [imageState, setImageState] = useState('loading')
  const problems = representativeProblems(group, deductions)
  if (!jobId || !problems.length) return null

  const toggle = () => {
    if (!open) setImageState('loading')
    setOpen(value => !value)
  }

  return (
    <div style={{ margin: '10px 0 20px' }}>
      <button onClick={toggle} style={{
        padding: '8px 14px', borderRadius: 8, border: '1px solid #5BB8F5',
        background: open ? '#eaf4ff' : '#fff', color: '#2a7fc9', fontWeight: 700,
        cursor: 'pointer', fontSize: 14,
      }}>
        {open ? '개선 레퍼런스 닫기' : `${REFERENCE_LABELS[group]} 개선 레퍼런스 이미지 보기`}
      </button>

      {open && (
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12, marginTop: 12, padding: 12, border: '1px solid #e5e5e5', borderRadius: 12,
          background: '#fafafa',
        }}>
          {problems.map((problem, index) => (
            <div key={problem.t}>
              <p style={{ margin: '0 0 6px', fontSize: 13, color: '#f07070', fontWeight: 700 }}>
                {problem.representative ? '대표 자세 장면' : '대표 문제 장면'} {index + 1} · {formatTime(problem.t)}
              </p>
              <img
                src={`/api/frame/${jobId}?t=${problem.t.toFixed(2)}`}
                alt={`${REFERENCE_LABELS[group]} 대표 문제 장면 ${index + 1}`}
                style={{ width: '100%', borderRadius: 8, display: 'block' }}
              />
            </div>
          ))}
          <div>
            <p style={{ margin: '0 0 6px', fontSize: 13, color: '#3d9d70', fontWeight: 700 }}>
              개선 레퍼런스 <span style={{ color: '#aaa', fontWeight: 400 }}>AI 생성</span>
            </p>
            {imageState === 'loading' && (
              <div style={{
                aspectRatio: '16 / 9', borderRadius: 8, background: '#eef7f2',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#6aa58a', fontSize: 13, textAlign: 'center', padding: 12,
              }}>
                대표 문제 장면 {problems.length}개를 바탕으로<br />개선 이미지를 만드는 중입니다...
              </div>
            )}
            {imageState === 'error' && (
              <div style={{ padding: 20, borderRadius: 8, background: '#fff5f5', color: '#f07070', fontSize: 13 }}>
                개선 이미지를 생성하지 못했습니다. 잠시 후 다시 열어주세요.
              </div>
            )}
            <img
              src={`/api/improvement-reference/${jobId}/${group}`}
              alt={`${REFERENCE_LABELS[group]} 개선 레퍼런스`}
              onLoad={() => setImageState('ready')}
              onError={() => setImageState('error')}
              style={{ width: '100%', borderRadius: 8, display: imageState === 'ready' ? 'block' : 'none' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function EvidenceCard({ point, evidence, color = '#5BB8F5' }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <p className={styles.llmText} style={{ margin: 0, fontWeight: 600, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, marginTop: 7, flexShrink: 0 }} />
        {point}
      </p>
      {evidence && <p className={styles.llmText} style={{ margin: '2px 0 0 14px', color: '#999', fontSize: 14 }}>{evidence}</p>}
    </div>
  )
}

function ReportState({ status, onRetry }) {
  if (status === 'loading' || status === 'idle') {
    return <p className={styles.llmText} style={{ color: '#888' }}>측정된 면접 태도를 바탕으로 분석과 개선 레퍼런스 이미지를 만들고 있습니다. 1~2분 정도 걸릴 수 있습니다...</p>
  }
  if (status === 'error') {
    return (
      <p className={styles.llmText} style={{ color: '#f07070' }}>
        분석을 불러오지 못했습니다.
        <button onClick={onRetry} style={{ marginLeft: 8, border: 0, background: 'none', color: '#5BB8F5', cursor: 'pointer' }}>다시 시도</button>
      </p>
    )
  }
  return null
}

function ModalityBlock({ color, analysis }) {
  const hasContent = analysis?.summary || analysis?.strengths?.length > 0 || analysis?.improvements?.length > 0
  if (!hasContent) return null
  return (
    <div>
      {analysis.summary && <p className={styles.llmText} style={{ margin: 0 }}>{analysis.summary}</p>}
      {analysis.strengths?.length > 0 && (
        <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
          {analysis.strengths.map((item, i) => <li key={i} className={styles.llmText} style={{ color: '#3d8d68' }}>{item}</li>)}
        </ul>
      )}
      {analysis.improvements?.length > 0 && (
        <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
          {analysis.improvements.map((item, i) => <li key={i} className={styles.llmText} style={{ color: '#b27720' }}>{item}</li>)}
        </ul>
      )}
    </div>
  )
}

function closestAnswer(answers, qStart) {
  if (!answers.length) return null
  return answers.reduce((best, ans) => {
    const diff = Math.abs((ans.start ?? 0) - (qStart ?? 0))
    return diff < best.diff ? { ans, diff } : best
  }, { ans: answers[0], diff: Infinity }).ans
}

function ModalityOverview({ report }) {
  const vision = report?.modality_analysis?.vision
  const voice  = report?.modality_analysis?.voice
  if (!vision && !voice) return null
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10, marginBottom: 18 }}>
      {voice && (
        <div className={styles.suggestionBox} style={{ borderLeftColor: '#50eba0', background: '#f0fff8' }}>
          <p className={styles.subLabel} style={{ color: '#3d9d70' }}>평가된 음성 특징 분석</p>
          <p className={styles.llmText}>{voice}</p>
        </div>
      )}
      {vision && (
        <div className={styles.suggestionBox} style={{ borderLeftColor: '#5BB8F5', background: '#f0f7ff' }}>
          <p className={styles.subLabel} style={{ color: '#5BB8F5' }}>평가된 비전 특징 분석</p>
          <p className={styles.llmText}>{vision}</p>
        </div>
      )}
    </div>
  )
}

function QuestionAnalysis({
  report, jobId, onJumpToVideo,
  expressionDeductions, gazeDeductions, postureDeductions,
  fillers, stutters, pauses, answers, fallbackTranscript,
}) {
  const questions = report?.per_question || []
  if (!questions.length) return null

  return (
    <>
      <ModalityOverview report={report} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {questions.map((question, index) => {
          const qStart = question.start_sec ?? 0
          const qEnd   = question.end_sec ?? Infinity
          const inRange = (t) => t != null && t >= qStart && t <= qEnd

          const qExpr    = expressionDeductions.filter(d => inRange(d.start))
          const qGaze    = gazeDeductions.filter(d => inRange(d.start))
          const qPosture = postureDeductions.filter(d => inRange(d.sec))
          const qPostureForRef = qPosture.length > 0
            ? qPosture
            : Number.isFinite(qEnd) && qEnd > qStart
              ? [qStart + (qEnd - qStart) / 3, qStart + (qEnd - qStart) * 2 / 3].map(sec => ({ sec, representative: true }))
              : []

          const qSpeechEvents = [
            ...fillers.occurrences.filter(occ => inRange(occ.time)).map(occ => ({
              timestamp: formatTime(occ.time),
              desc:      `습관어 "${occ.word}" 감지`,
              startSec:  Math.max(0, (occ.time ?? 0) - 0.5),
              endSec:    (occ.time ?? 0) + 1.5,
            })),
            ...stutters.occurrences.filter(occ => inRange(occ.time)).map(occ => ({
              timestamp: formatTime(occ.time),
              desc:      `더듬음 "${occ.word}" 감지`,
              startSec:  Math.max(0, (occ.time ?? 0) - 0.5),
              endSec:    (occ.time ?? 0) + 1.5,
            })),
          ].sort((a, b) => a.timestamp.localeCompare(b.timestamp))

          const qPauses = pauses.occurrences
            .filter(occ => inRange(occ.start))
            .map(occ => ({
              t: occ.start,
              timestamp: formatTime(occ.start),
              desc: `긴 침묵 ${(occ.duration ?? (occ.end - occ.start)).toFixed(1)}초`,
            }))

          const qAnswer     = closestAnswer(answers, qStart)
          const qSpm        = qAnswer?.language_analysis?.metrics?.speech_rate?.spm
          const qSpmLabel   = qAnswer?.language_analysis?.metrics?.speech_rate?.label
          const qTranscript = qAnswer?.language_analysis?.raw_data?.transcript
            || (questions.length === 1 ? fallbackTranscript : '')

          return (
            <div key={question.index ?? index} style={{ border: '1px solid #eee', borderRadius: 12, padding: 16 }}>
              <p style={{ fontWeight: 700, color: '#333', fontSize: 19, margin: '0 0 4px' }}>Q{index + 1}. {question.question_label}</p>
              <p style={{ fontSize: 13, color: '#aaa', margin: '0 0 14px' }}>
                {formatTime(question.start_sec)} ~ {formatTime(question.end_sec)} 구간
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* 비전 분석 */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#5BB8F5', margin: 0 }}>비전 분석</p>

                  {(qExpr.length > 0 || qGaze.length > 0 || qPosture.length > 0) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {qExpr.map((d, i) => (
                        <span
                          key={`e${i}`}
                          onClick={() => onJumpToVideo(d.start)}
                          style={{ padding: '4px 10px', borderRadius: 8, background: '#f5f5f5', border: '1px solid #e0e0e0', fontSize: 13, color: '#555', cursor: 'pointer' }}
                        >
                          <b style={{ color: '#50eba0' }}>{formatTime(d.start)}</b> 표정
                        </span>
                      ))}
                      {qGaze.map((d, i) => (
                        <span
                          key={`g${i}`}
                          onClick={() => onJumpToVideo(d.start)}
                          style={{ padding: '4px 10px', borderRadius: 8, background: '#f5f5f5', border: '1px solid #e0e0e0', fontSize: 13, color: '#555', cursor: 'pointer' }}
                        >
                          <b style={{ color: '#5BB8F5' }}>{formatTime(d.start)}</b> 시선
                        </span>
                      ))}
                      {qPosture.map((d, i) => (
                        <span
                          key={`p${i}`}
                          onClick={() => onJumpToVideo(d.sec)}
                          style={{ padding: '4px 10px', borderRadius: 8, background: '#fff5f5', border: '1px solid #f07070', fontSize: 13, color: '#555', cursor: 'pointer' }}
                        >
                          <b style={{ color: '#f07070' }}>{formatTime(d.sec)}</b> 구부정
                        </span>
                      ))}
                    </div>
                  )}

                  {qExpr.length > 0 && <ReferenceComparison jobId={jobId} group="expression" deductions={qExpr} />}
                  {qGaze.length > 0 && <ReferenceComparison jobId={jobId} group="gaze" deductions={qGaze} />}
                  {qPostureForRef.length > 0 && <ReferenceComparison jobId={jobId} group="posture" deductions={qPostureForRef} />}

                  <ModalityBlock color="#5BB8F5" analysis={question.vision} />
                </div>

                {/* 음성 분석 */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#3d9d70', margin: 0 }}>음성 분석</p>

                  {qSpm != null && (
                    <div style={{ fontSize: 14, color: '#555' }}>
                      발화 속도 <b>{Math.round(qSpm)} spm</b>{qSpmLabel ? ` (${qSpmLabel})` : ''}
                    </div>
                  )}

                  {qTranscript && (
                    <p className={styles.llmText} style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, margin: 0, color: '#666' }}>
                      {qTranscript}
                    </p>
                  )}

                  {qSpeechEvents.length > 0 && (
                    <div className={styles.clips}>
                      {groupSpeechEvents(qSpeechEvents).map((g, i) => (
                        <AudioClipCard
                          key={i}
                          timestamp={g.timestamp}
                          descs={g.descs}
                          jobId={jobId}
                          startSec={Math.max(0, (g.startSec ?? 0) - 0.5)}
                          endSec={(g.endSec ?? 0) + 1.5}
                        />
                      ))}
                    </div>
                  )}

                  {qPauses.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {qPauses.map((d, i) => (
                        <span
                          key={i}
                          onClick={() => onJumpToVideo(d.t)}
                          style={{
                            padding: '4px 10px', borderRadius: 8, background: '#f5f5f5',
                            border: '1px solid #e0e0e0', fontSize: 13, color: '#555', cursor: 'pointer',
                          }}
                        >
                          <b style={{ color: '#f5b942' }}>{d.timestamp}</b> {d.desc}
                        </span>
                      ))}
                    </div>
                  )}

                  <ModalityBlock color="#3d9d70" analysis={question.voice} />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

function InterviewComparison({ current, previous, diff }) {
  if (!previous) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: '#888', background: '#fafafa', borderRadius: 12 }}>
        아직 비교할 이전 기록이 없습니다.<br />다음 면접부터 좋아진 점과 달라진 흐름을 함께 보여드릴게요.
      </div>
    )
  }

  const comparable = SCORE_LABELS
    .map(item => {
      const currentScore = current?.scores?.[item.key]
      const previousScore = previous?.scores?.[item.key]
      return {
        ...item,
        current: currentScore,
        previous: previousScore,
        change: diff?.[item.key] ?? (
          currentScore != null && previousScore != null ? currentScore - previousScore : null
        ),
      }
    })
    .filter(item => item.current != null && item.previous != null)

  if (!comparable.length) {
    return <p className={styles.llmText} style={{ color: '#888' }}>두 기록에서 함께 비교할 수 있는 항목이 없습니다.</p>
  }

  const improved = comparable.filter(item => item.change > 1).sort((a, b) => b.change - a.change)
  const declined = comparable.filter(item => item.change < -1).sort((a, b) => a.change - b.change)
  const steady = comparable
    .filter(item => Math.abs(item.change ?? 0) <= 1)
    .sort((a, b) => b.current - a.current)

  const names = items => items.slice(0, 3).map(item => item.label).join(', ')
  const improvedText = improved.length
    ? `${names(improved)}에서 이전보다 더 안정된 모습을 보였습니다. 특히 ${improved[0].label}의 변화가 가장 뚜렷합니다.`
    : '이전보다 뚜렷하게 좋아진 항목은 아직 없지만, 큰 흔들림 없이 유지한 부분을 다음 연습의 기반으로 삼을 수 있습니다.'
  const declinedText = declined.length
    ? `${names(declined)}은 이전보다 다소 흔들렸습니다. 다음 연습에서는 ${declined[0].label}부터 집중해서 확인해보세요.`
    : '이전보다 눈에 띄게 나빠진 항목은 없습니다. 현재의 말하기와 비언어 태도를 그대로 유지해보세요.'
  const steadyText = steady.length
    ? `${names(steady)}은 이전과 비슷한 수준을 유지했습니다. 급하게 바꾸기보다 지금의 안정감을 이어가는 것이 좋습니다.`
    : '이번에는 여러 항목에서 변화가 나타났습니다. 한꺼번에 교정하기보다 변화가 큰 항목부터 하나씩 다듬어보세요.'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ padding: '12px 8px 4px' }}>
        <ComparisonChart
          labels={comparable.map(item => item.label)}
          currentScores={comparable.map(item => item.current)}
          previousScores={comparable.map(item => item.previous)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
        <div className={styles.suggestionBox} style={{ borderLeftColor: '#50eba0', background: '#f0fff8' }}>
          <p className={styles.subLabel} style={{ color: '#3d9d70' }}>좋아진 점</p>
          <p className={styles.llmText}>{improvedText}</p>
        </div>
        <div className={styles.suggestionBox} style={{ borderLeftColor: '#f5b942', background: '#fffdf5' }}>
          <p className={styles.subLabel} style={{ color: '#b27720' }}>조금 더 신경 쓸 점</p>
          <p className={styles.llmText}>{declinedText}</p>
        </div>
        <div className={styles.suggestionBox} style={{ borderLeftColor: '#5BB8F5', background: '#f0f7ff' }}>
          <p className={styles.subLabel} style={{ color: '#2a7fc9' }}>꾸준히 유지된 점</p>
          <p className={styles.llmText}>{steadyText}</p>
        </div>
      </div>
    </div>
  )
}

const REPORT_CARD_STYLE = {
  background: '#fafafa',
  border: '1px solid #ececec',
  borderRadius: 14,
  padding: '16px 18px',
}

function OverallReportView({ report }) {
  const summary = report.executive_summary || {}
  const patterns = report.behavior_pattern_analysis || {}
  const competency = report.competency_assessment || {}
  const priorities = report.priority_improvements || []
  const plan = report.training_plan || []
  const competencyRows = [
    ['비전 분석', competency.vision, '#5BB8F5'],
    ['음성 분석', competency.voice, '#3d9d70'],
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <p style={{ fontSize: 17, fontWeight: 700, color: '#333', margin: '0 0 10px' }}>종합 면접 진단</p>
        <div style={REPORT_CARD_STYLE}>
          <p className={styles.llmText} style={{ margin: 0 }}>{summary.overall_evaluation}</p>
          {summary.priority_area && (
            <p className={styles.llmText} style={{ margin: '10px 0 0' }}>
              <b style={{ color: '#333' }}>가장 먼저 바꿀 점</b> — {summary.priority_area}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 14 }}>
          <div style={{ flex: '1 1 260px', ...REPORT_CARD_STYLE }}>
            <p style={{ fontSize: 14, fontWeight: 700, color: '#3d9d70', margin: '0 0 10px' }}>핵심 강점</p>
            {(summary.key_strengths || []).map((item, i) => <EvidenceCard key={i} {...item} color="#50eba0" />)}
          </div>
          <div style={{ flex: '1 1 260px', ...REPORT_CARD_STYLE }}>
            <p style={{ fontSize: 14, fontWeight: 700, color: '#d97a7a', margin: '0 0 10px' }}>우선 보완점</p>
            {(summary.key_weaknesses || []).map((item, i) => <EvidenceCard key={i} {...item} color="#f07070" />)}
          </div>
        </div>
      </div>

      {(patterns.patterns?.length > 0 || patterns.note) && (
        <div>
          <p style={{ fontSize: 17, fontWeight: 700, color: '#333', margin: '0 0 10px' }}>면접 행동 패턴 종합 진단</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(patterns.patterns || []).map((pattern, i) => (
              <div key={i} style={REPORT_CARD_STYLE}>
                <p className={styles.llmText} style={{ margin: 0, fontWeight: 600 }}>{pattern.observation}</p>
                {pattern.evidence && <p className={styles.llmText} style={{ margin: '6px 0 0', color: '#999', fontSize: 14 }}>근거: {pattern.evidence}</p>}
                {pattern.coaching && <p className={styles.llmText} style={{ margin: '6px 0 0' }}>{pattern.coaching}</p>}
              </div>
            ))}
          </div>
          {patterns.note && <p className={styles.llmText} style={{ color: '#999', marginTop: 10 }}>{patterns.note}</p>}
        </div>
      )}

      <div>
        <p style={{ fontSize: 17, fontWeight: 700, color: '#333', margin: '0 0 10px' }}>역량별 심층 평가</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {competencyRows.map(([label, text, color]) => text && (
            <div key={label} style={REPORT_CARD_STYLE}>
              <p style={{ fontSize: 14, fontWeight: 700, color, margin: '0 0 6px' }}>{label}</p>
              <p className={styles.llmText} style={{ margin: 0 }}>{text}</p>
            </div>
          ))}
        </div>
      </div>

      {priorities.length > 0 && (
        <div>
          <p style={{ fontSize: 17, fontWeight: 700, color: '#333', margin: '0 0 10px' }}>핵심 개선 과제</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {priorities.map((item, i) => (
              <div key={i} style={REPORT_CARD_STYLE}>
                <p style={{ fontSize: 15, fontWeight: 700, color: '#333', margin: '0 0 6px' }}>{i + 1}. {item.title}</p>
                {item.rationale && <p className={styles.llmText} style={{ margin: 0 }}>{item.rationale}</p>}
                {item.action && <p className={styles.llmText} style={{ margin: '6px 0 0' }}><b>실행 방법</b> — {item.action}</p>}
                {item.success_criteria && <p className={styles.llmText} style={{ margin: '6px 0 0', color: '#3d9d70' }}><b>확인 기준</b> — {item.success_criteria}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {plan.length > 0 && (
        <div>
          <p style={{ fontSize: 17, fontWeight: 700, color: '#333', margin: '0 0 10px' }}>개인 맞춤형 면접 훈련 계획</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {plan.map((item, i) => (
              <div key={i} style={REPORT_CARD_STYLE}>
                <p style={{ fontSize: 15, fontWeight: 700, color: '#333', margin: '0 0 6px' }}>{item.goal}</p>
                <p className={styles.llmText} style={{ margin: 0 }}>{item.method}</p>
                {item.frequency && <p className={styles.llmText} style={{ margin: '6px 0 0', color: '#999' }}>주기: {item.frequency}</p>}
                {item.check_criteria && <p className={styles.llmText} style={{ margin: '4px 0 0', color: '#999' }}>확인 기준: {item.check_criteria}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function CorrectionImageSlot({ url }) {
  return (
    <div className={styles.correctionImageSlot}>
      {url
        ? <img src={url} alt="교정 제안 이미지" className={styles.correctionImage} />
        : <div className={styles.correctionImagePlaceholder}>
            <svg viewBox="0 0 40 40" fill="none">
              <rect x="2" y="2" width="36" height="36" rx="6" stroke="#ccc" strokeWidth="1.5" strokeDasharray="4 3"/>
              <path d="M20 14v12M14 20h12" stroke="#ccc" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span>교정 제안 이미지<br/>(이미지 생성 모델 연결 후 표시)</span>
          </div>
      }
    </div>
  )
}


export default function ResultsDetail() {
  const navigate    = useNavigate()
  const location    = useLocation()
  const compareData = location.state?.compareData || null
  const videoRef        = useRef(null)
  const videoSectionRef = useRef(null)

  function jumpToVideoTime(t) {
    videoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const el = videoRef.current
    if (!el) return
    el.currentTime = t
    el.play()
  }

  const jobId              = compareData?.current?.job_id || null
  const scores             = compareData?.current?.scores || {}
  const previousResult     = compareData?.previous || null
  const scoreDiff          = compareData?.diff || {}
  const [deepReport, setDeepReport] = useState(null)
  const [deepStatus, setDeepStatus] = useState('idle')       // 'idle' | 'loading' | 'ready' | 'error'
  const [scoreHistory, setScoreHistory] = useState([])
  const [historyStatus, setHistoryStatus] = useState('loading')

  function loadDeepReport() {
    if (!jobId || deepStatus === 'loading') return
    setDeepStatus('loading')
    fetch(`/api/deep-report/${jobId}`)
      .then(res => { if (!res.ok) throw new Error(res.status); return res.json() })
      .then(data => { setDeepReport(data); setDeepStatus('ready') })
      .catch(() => setDeepStatus('error'))
  }

  useEffect(() => {
    if (!jobId) return
    setDeepReport(null)
    setDeepStatus('loading')
    let cancelled = false
    fetch(`/api/deep-report/${jobId}`)
      .then(res => { if (!res.ok) throw new Error(res.status); return res.json() })
      .then(data => {
        if (!cancelled) { setDeepReport(data); setDeepStatus('ready') }
      })
      .catch(() => { if (!cancelled) setDeepStatus('error') })
    return () => { cancelled = true }
  }, [jobId])

  useEffect(() => {
    let cancelled = false
    setHistoryStatus('loading')
    getHistory()
      .then(records => {
        if (cancelled) return
        const owner = compareData?.current?.username
        const normalized = records
          .filter(record => !owner || record.username === owner)
          .map(record => ({ ...record, overallScore: getOverallScore(record) }))
          .filter(record => record.overallScore != null && record.timestamp)
          .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        setScoreHistory(normalized)
        setHistoryStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setHistoryStatus('error')
      })
    return () => { cancelled = true }
  }, [compareData?.current?.username])
  const lang               = compareData?.current?.language_analysis || {}
  const metrics            = lang.metrics || {}
  const raw                = lang.raw_data || {}
  const answers            = compareData?.current?.answers || []
  const displayTranscript  = compareData?.current?.corrected_transcript || raw.transcript || ''

  // ── 비언어 분석 데이터 ───────────────────────────────────────────────────
  const nv              = compareData?.current?.nonverbal_analysis || {}
  const nvStatus        = nv.status || null
  const gazeSummary     = nv.gaze_summary || {}
  const exprSummary     = nv.expression_summary || {}
  const postureSummary  = nv.posture_summary || {}
  const gazeDeductions  = nv.gaze_deductions || []
  const expressionDeductions = nv.expression_deductions || []
  const postureDeductions = nv.posture_deductions || []
  const hasNvData       = nvStatus === 'success' || nvStatus === 'partial'

  const radarValues  = SCORE_LABELS.map(({ key }) => scores[key] ?? 0)
  const validScores  = SCORE_LABELS.map(({ key }) => scores[key]).filter(v => v != null)
  const avg          = validScores.length > 0
    ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length)
    : null
  const avgGrade = getGrade(avg)

  // ── 언어 분석 데이터 ─────────────────────────────────────────────────────
  const speechRate = metrics.speech_rate     || {}
  const fillers    = metrics.filler_word     || { count: 0, occurrences: [] }
  const stutters   = metrics.stuttering      || { count: 0, occurrences: [] }
  const pauses     = metrics.long_pauses     || { count: 0, occurrences: [] }

  const hasLangData = lang.status === 'success'

  // ── 영상 타임라인에 표시할 문제 구간 마커 ──────────────────────────────────
  const videoMarkers = [
    ...expressionDeductions.map(d => ({ t: d.start, color: '#50eba0', label: '표정' })),
    ...gazeDeductions.map(d => ({ t: d.start, color: '#5BB8F5', label: '시선 이탈' })),
    ...postureDeductions.map(d => ({ t: d.sec, color: '#f07070', label: '구부정' })),
    ...fillers.occurrences.map(occ => ({ t: occ.time, color: '#f5b942', label: `습관어 "${occ.word}"` })),
    ...stutters.occurrences.map(occ => ({ t: occ.time, color: '#b27720', label: `더듬음 "${occ.word}"` })),
    ...pauses.occurrences.map(occ => ({ t: occ.start, color: '#aaa', label: '긴 침묵' })),
  ].filter(m => m.t != null)

  return (
    <div className={styles.pageLayout}>

      {/* ════ 좌측 패널: 레이더 차트 (고정) ════ */}
      <aside className={styles.leftPanel}>
        <div className={styles.leftInner}>
          <PanelLogo />
          <h2 className={styles.leftTitle}>분석 결과</h2>

          <div className={styles.avgBadge}>
            <span className={styles.avgScore}>{avg != null ? `${avg}점` : '집계 중'}</span>
            <span className={styles.avgGrade} style={{ color: avgGrade.color }}>{avgGrade.text}</span>
          </div>

          <div className={styles.chartWrap}>
            <RadarChart scores={radarValues} />
          </div>

          <div className={styles.scoreList}>
            {SCORE_LABELS.map(({ key, label, color }) => {
              const score = scores[key] ?? null
              const grade = getGrade(score)
              return (
                <div className={styles.scoreRow} key={key}>
                  <span className={styles.scoreLabel}>{label}</span>
                  <div className={styles.scoreTrack}>
                    {score != null ? (
                      <div className={styles.scoreFill} style={{ width: `${score}%`, background: color }} />
                    ) : (
                      <div className={styles.scoreFill} style={{ width: '100%', background: '#eee' }} />
                    )}
                  </div>
                  <span className={styles.scoreNum}>{score != null ? score : '—'}</span>
                  <span className={styles.scoreGrade} style={{ color: grade.color }}>{grade.text}</span>
                </div>
              )
            })}
          </div>

          <div className={`${styles.leftActions} ${styles.printHide}`}>
            <button className={styles.pdfBtn} onClick={() => window.print()}>
              <svg viewBox="0 0 20 20" fill="none">
                <path d="M6 2h8l4 4v12H2V2h4z" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M6 2v4h8V2" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M6 12h8M6 15h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              PDF로 저장
            </button>
            <button className={styles.homeBtn} onClick={() => navigate('/')}>처음으로</button>
          </div>
        </div>
      </aside>

      {/* ════ 우측 패널: 상세 분석 (스크롤) ════ */}
      <main className={styles.rightPanel}>
        <h2 className={styles.rightTitle}>상세 분석 결과</h2>

        {/* ── 비전 분석 · 음성 분석 점수 요약 ── */}
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <span className={styles.sectionDot} style={{ background: '#50eba0' }} />
            비전 분석
          </h3>
          {!hasNvData ? (
            <div style={{ padding: '24px 0', textAlign: 'center', color: '#aaa', fontSize: 15,
              border: '1.5px dashed #e0e0e0', borderRadius: 12 }}>
              비전 분석 데이터가 없습니다
            </div>
          ) : (
            <div className={styles.statsRow}>
              {[
                { label: '표정 안정성 점수', val: scores['표정안정성'] != null ? `${scores['표정안정성']}점` : '—' },
                { label: '긍정 표정 비율',   val: exprSummary.positive_ratio != null ? `${Math.round(exprSummary.positive_ratio * 100)}%` : '—', color: '#50eba0' },
                { label: '시선 처리 점수',  val: scores['시선처리'] != null ? `${scores['시선처리']}점` : '—' },
                { label: '정면 시선 비율',  val: gazeSummary.gaze_ratio != null ? `${Math.round(gazeSummary.gaze_ratio * 100)}%` : '—', color: '#5BB8F5' },
                { label: '자세 안정성 점수', val: scores['자세안정성'] != null ? `${scores['자세안정성']}점` : '—' },
                { label: '구부정 횟수',      val: postureSummary.slouch_count != null ? `${postureSummary.slouch_count}회` : '—',
                  color: postureSummary.slouch_count > 5 ? '#f07070' : undefined },
                { label: '구부정 비율',      val: postureSummary.slouch_ratio != null ? `${Math.round(postureSummary.slouch_ratio * 100)}%` : '—' },
              ].map(s => (
                <div className={styles.statCard} key={s.label}>
                  <span className={styles.statLabel}>{s.label}</span>
                  <span className={styles.statValue} style={s.color ? { color: s.color } : {}}>{s.val}</span>
                </div>
              ))}
            </div>
          )}

          <h3 className={styles.sectionTitle} style={{ marginTop: 20 }}>
            <span className={styles.sectionDot} style={{ background: '#50eba0' }} />
            음성 분석
          </h3>
          {!hasLangData ? (
            <div style={{ padding: '24px 0', textAlign: 'center', color: '#aaa', fontSize: 15 }}>
              음성 분석 데이터를 불러올 수 없습니다.
            </div>
          ) : (
            <div className={styles.statsRow}>
              {[
                { label: '발화 속도 점수', val: `${scores['발화속도'] ?? '—'}점` },
                { label: '음성 명확성 점수', val: `${scores['음성명확성'] ?? '—'}점` },
                { label: '유창성·침묵 점수', val: `${scores['유창성침묵'] ?? '—'}점` },
                { label: '습관어 점수',    val: `${scores['습관어'] ?? '—'}점` },
                { label: '속도 평가',      val: speechRate.label || '—',   color: '#50eba0' },
                { label: '분당 음절 수',   val: speechRate.spm != null ? `${Math.round(speechRate.spm)} spm` : '—' },
                { label: '습관어 횟수',    val: `${fillers.count}회` },
                { label: '더듬음 횟수',    val: `${stutters.count}회` },
                { label: '긴 침묵 횟수',   val: `${pauses.count}회` },
              ].map(s => (
                <div className={styles.statCard} key={s.label}>
                  <span className={styles.statLabel}>{s.label}</span>
                  <span className={styles.statValue} style={s.color ? { color: s.color } : {}}>{s.val}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── 영상 보기 — 문제 타임라인 표시 ── */}
        {jobId && (
          <section className={styles.section} ref={videoSectionRef}>
            <h3 className={styles.sectionTitle}>
              <span className={styles.sectionDot} style={{ background: '#5BB8F5' }} />
              영상 보기
            </h3>
            <VideoWithTimeline src={getVideoUrl(jobId)} markers={videoMarkers} videoRef={videoRef} />
          </section>
        )}

        {/* ── 질문별 정밀 분석 (음성·비전 타임라인 통합) ── */}
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <span className={styles.sectionDot} style={{ background: '#5BB8F5' }} />
            질문별 정밀 분석
          </h3>
          {deepStatus === 'ready' && deepReport
            ? <QuestionAnalysis
                report={deepReport}
                jobId={jobId}
                onJumpToVideo={jumpToVideoTime}
                expressionDeductions={expressionDeductions}
                gazeDeductions={gazeDeductions}
                postureDeductions={postureDeductions}
                fillers={fillers}
                stutters={stutters}
                pauses={pauses}
                answers={answers}
                fallbackTranscript={displayTranscript}
              />
            : <ReportState status={deepStatus} onRetry={loadDeepReport} />
          }
        </section>

        {/* ── 음성·비전 특징을 합친 최종 면접 태도 리포트 ── */}
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <span className={styles.sectionDot} style={{ background: '#5BB8F5' }} />
            종합 리포트
          </h3>
          {deepStatus === 'ready' && deepReport
            ? <OverallReportView report={deepReport} />
            : <ReportState status={deepStatus} onRetry={loadDeepReport} />
          }
        </section>

        {/* ── 이전 기록과의 변화 비교 ── */}
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <span className={styles.sectionDot} style={{ background: '#50eba0' }} />
            이전 면접과 비교
          </h3>
          <p className={styles.llmText} style={{ color: '#777', margin: '0 0 14px' }}>
            파란 막대는 이전 면접, 빨간 막대는 이번 면접입니다. 항목별 막대 높이를 비교해 면접 태도의 변화를 확인할 수 있습니다.
          </p>
          <InterviewComparison
            current={compareData?.current}
            previous={previousResult}
            diff={scoreDiff}
          />
        </section>

        {/* ── 시간별 종합 점수 추이 ── */}
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>
            <span className={styles.sectionDot} style={{ background: '#5BB8F5' }} />
            시간별 종합 점수 추이
          </h3>
          <p className={styles.llmText} style={{ color: '#777', margin: '0 0 14px' }}>
            지금까지 완료한 면접의 종합 점수를 시간순으로 보여줍니다.
          </p>
          {historyStatus === 'loading' && (
            <p className={styles.llmText} style={{ color: '#888' }}>점수 기록을 불러오는 중입니다...</p>
          )}
          {historyStatus === 'error' && (
            <p className={styles.llmText} style={{ color: '#f07070' }}>점수 기록을 불러오지 못했습니다.</p>
          )}
          {historyStatus === 'ready' && scoreHistory.length === 0 && (
            <p className={styles.llmText} style={{ color: '#888' }}>표시할 점수 기록이 없습니다.</p>
          )}
          {historyStatus === 'ready' && scoreHistory.length > 0 && (
            <ScoreTrendChart records={scoreHistory} />
          )}
        </section>
      </main>
    </div>
  )
}
