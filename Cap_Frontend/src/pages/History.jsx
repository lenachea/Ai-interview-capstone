import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AppLogo from '../components/AppLogo'
import styles from '../styles/History.module.css'
import { getHistory, deleteHistory, compareResults, compareRealtimeResults } from '../lib/api'

const TABS = [
  { key: 'interview', label: '실시간 모의면접 · 영상 분석' },
  { key: 'practice',  label: '실전연습' },
]

function recordTab(record) {
  return record.videotype === 'practice' ? 'practice' : 'interview'
}

function getGrade(score) {
  if (score == null) return { text: '대기 중', color: '#aaa' }
  if (score >= 90)   return { text: '매우 우수', color: '#50eba0' }
  if (score >= 75)   return { text: '우수',     color: '#5BB8F5' }
  if (score >= 60)   return { text: '보통',     color: '#f5b942' }
  return                    { text: '개선 필요', color: '#f07070' }
}

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('ko-KR', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  })
}

function avgScore(scores) {
  if (!scores) return null
  const values = Object.values(scores).filter(v => typeof v === 'number')
  if (!values.length) return null
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length)
}

export default function History() {
  const navigate = useNavigate()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')
  const [openingId, setOpeningId] = useState(null)
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected]     = useState(() => new Set())
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting]     = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.some(t => t.key === searchParams.get('tab')) ? searchParams.get('tab') : 'interview'
  const visible = records.filter(r => recordTab(r) === tab)
  const allSelected = visible.length > 0 && visible.every(r => selected.has(r.job_id))

  useEffect(() => {
    getHistory()
      .then(setRecords)
      .catch(() => setError('기록을 불러오지 못했습니다. 백엔드 서버 상태를 확인해주세요.'))
      .finally(() => setLoading(false))
  }, [])

  function exitSelectMode() {
    setSelectMode(false)
    setSelected(new Set())
    setConfirming(false)
  }

  function changeTab(key) {
    exitSelectMode()
    setSearchParams({ tab: key }, { replace: true })
  }

  function toggle(jobId) {
    setConfirming(false)
    setSelected(prev => {
      const next = new Set(prev)
      next.has(jobId) ? next.delete(jobId) : next.add(jobId)
      return next
    })
  }

  function toggleAll() {
    setConfirming(false)
    setSelected(allSelected ? new Set() : new Set(visible.map(r => r.job_id)))
  }

  async function openRecord(record) {
    if (openingId) return
    setOpeningId(record.job_id)
    try {
      const compareData = record.videotype
        ? await compareRealtimeResults(record.job_id)
        : await compareResults(record.job_id)
      navigate('/results', { state: { jobId: record.job_id, compareData } })
    } catch {
      setError('결과를 불러오지 못했습니다. 다시 시도해주세요.')
      setOpeningId(null)
    }
  }

  async function removeSelected() {
    setDeleting(true)
    setError('')
    const removed = []
    const failed = []
    for (const jobId of selected) {
      try {
        await deleteHistory(jobId)
        removed.push(jobId)
      } catch (e) {
        failed.push(e.message)
      }
    }
    setRecords(prev => prev.filter(r => !removed.includes(r.job_id)))
    setDeleting(false)
    if (failed.length) {
      setError(`${failed.length}개 기록을 삭제하지 못했습니다: ${failed[0]}`)
      setSelected(prev => new Set([...prev].filter(id => !removed.includes(id))))
      setConfirming(false)
    } else {
      exitSelectMode()
    }
  }

  return (
    <div className={styles.container}>
      <AppLogo />
      <div className={styles.gradientMint} />
      <div className={styles.gradientBlue} />

      <div className={styles.content}>
        <h2 className={styles.title}>지난기록 보기</h2>

        {loading && <p className={styles.hint}>불러오는 중...</p>}
        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.tabs} role="tablist">
          {TABS.map(t => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`}
              onClick={() => changeTab(t.key)}
              disabled={deleting}
            >
              {t.label}
              <span className={styles.tabCount}>{records.filter(r => recordTab(r) === t.key).length}</span>
            </button>
          ))}
        </div>

        {visible.length > 0 && (
          <div className={styles.toolbar}>
            {!selectMode ? (
              <button className={styles.toolBtn} onClick={() => setSelectMode(true)} disabled={openingId != null}>
                선택
              </button>
            ) : confirming ? (
              <>
                <span className={styles.confirmText}>
                  선택한 {selected.size}개 기록을 삭제할까요? 영상 파일까지 지워지고 되돌릴 수 없어요.
                </span>
                <button className={styles.dangerBtn} onClick={removeSelected} disabled={deleting}>
                  {deleting ? '삭제 중...' : '삭제'}
                </button>
                <button className={styles.toolBtn} onClick={() => setConfirming(false)} disabled={deleting}>
                  취소
                </button>
              </>
            ) : (
              <>
                <button className={styles.toolBtn} onClick={toggleAll}>
                  {allSelected ? '전체 해제' : '전체 선택'}
                </button>
                <span className={styles.selectedCount}>{selected.size}개 선택됨</span>
                <button
                  className={styles.dangerBtn}
                  onClick={() => setConfirming(true)}
                  disabled={selected.size === 0}
                >
                  삭제
                </button>
                <button className={styles.toolBtn} onClick={exitSelectMode}>
                  취소
                </button>
              </>
            )}
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <p className={styles.hint}>아직 완료된 {TABS.find(t => t.key === tab).label} 기록이 없습니다.</p>
        )}

        <div className={styles.list}>
          {visible.map((r) => {
            const avg = avgScore(r.scores)
            const grade = getGrade(avg)
            const isSelected = selected.has(r.job_id)
            return (
              <button
                key={r.job_id}
                className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
                onClick={() => (selectMode ? toggle(r.job_id) : openRecord(r))}
                disabled={openingId != null || deleting}
                aria-pressed={selectMode ? isSelected : undefined}
              >
                {selectMode && (
                  <span className={`${styles.checkbox} ${isSelected ? styles.checkboxOn : ''}`} aria-hidden="true">
                    {isSelected ? '✓' : ''}
                  </span>
                )}
                <div className={styles.cardMain}>
                  <span className={styles.cardFilename}>{r.filename || '모의면접'}</span>
                  <span className={styles.cardMeta}>
                    {r.category && <span className={styles.cardTag}>{r.category}</span>}
                    {tab === 'interview' && (
                      <span className={styles.cardTag}>{r.videotype === 'realtime' ? '실시간 모의면접' : '영상 분석'}</span>
                    )}
                    <span className={styles.cardDate}>{formatDate(r.timestamp)}</span>
                  </span>
                </div>
                <div className={styles.cardScore}>
                  <span className={styles.scoreNum}>{avg != null ? `${avg}점` : '—'}</span>
                  <span className={styles.scoreGrade} style={{ color: grade.color }}>{grade.text}</span>
                </div>
              </button>
            )
          })}
        </div>

        <button className={styles.homeBtn} onClick={() => navigate('/')}>처음으로</button>
      </div>
    </div>
  )
}
