import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadResumeData, type ResumeFormData } from '../utils/storage'
import { fetchResumeData } from '../services/resumeData'
import { STREAM_ENDPOINTS, type AnalyzeResult } from '../services/api'
import { useStream } from '../hooks/useStream'
import { useProgressiveJSON } from '../hooks/useProgressiveJSON'
import StreamProgress from '../components/StreamProgress'
import StreamCancel from '../components/StreamCancel'
import CountUpNumber from '../components/CountUpNumber'
import ErrorState from '../components/ErrorState'
import { CheckCircleIcon, CircleDashedIcon } from '@phosphor-icons/react'

type ViewMode = 'input' | 'streaming' | 'error' | 'result'
const JD_LIMIT = 20000

export default function Analyze() {
  const [jdText, setJdText] = useState('')
  const [data, setData] = useState<ResumeFormData>(() => loadResumeData())
  const [loadingProfile, setLoadingProfile] = useState(true)

  useEffect(() => {
    fetchResumeData()
      .then((serverData) => {
        if (serverData) setData(serverData)
      })
      .finally(() => setLoadingProfile(false))
  }, [])
  const hasEvidence = Boolean(data.education.school || data.skills.length || data.projects.length)

  const {
    status,
    data: result,
    rawText,
    errorMsg,
    start,
    abort,
    reset,
  } = useStream<AnalyzeResult>(STREAM_ENDPOINTS.jobAnalyze)

  const progressive = useProgressiveJSON<AnalyzeResult>(
    rawText,
    {
      matchScore: 'number',
      requiredSkills: 'array',
      advantages: 'array',
      gaps: 'array',
    },
    status,
  )

  const streamSteps = [
    { key: 'matchScore', label: '匹配度分析' },
    { key: 'requiredSkills', label: '技能要求' },
    { key: 'advantages', label: '你的优势' },
    { key: 'gaps', label: '待补充证据' },
  ]

  const currentView: ViewMode =
    status === 'streaming'
      ? 'streaming'
      : status === 'error'
        ? 'error'
        : status === 'done'
          ? 'result'
          : 'input'

  const handleAnalyze = () => {
    if (!jdText.trim() || jdText.length > JD_LIMIT || loadingProfile) return
    start({
      jd: jdText,
      userSkills: data.skills,
      candidate: {
        summary: '',
        education: data.education,
        projects: data.projects,
      },
    })
  }

  const handleReset = () => {
    reset()
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      {/* 页眉 */}
      <header className="workspace-heading">
        <h1>岗位分析</h1>
        <p>粘贴招聘描述，查看岗位要求、已有证据和待补充的信息。</p>
      </header>

      {currentView === 'input' && (
        <div className="workspace-panel p-5 sm:p-8">
          <label htmlFor="job-description" className="block text-sm font-semibold text-ink">
            岗位描述（JD）
          </label>
          <textarea
            id="job-description"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            rows={16}
            maxLength={JD_LIMIT}
            placeholder="粘贴招聘岗位要求到这里..."
            className="mt-2 w-full rounded-xl border border-border bg-surface-warm/30 px-4 py-3 text-sm text-ink placeholder:text-ink-muted/40 transition-all duration-200 focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/15 focus:outline-none"
          />
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-ink-muted">
              {jdText.length.toLocaleString()} / {JD_LIMIT.toLocaleString()}
            </p>
            <button
              onClick={handleAnalyze}
              disabled={!jdText.trim() || loadingProfile || status === 'streaming'}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-30 disabled:shadow-none"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
              开始分析
            </button>
          </div>
          {!hasEvidence && (
            <div className="mt-5 rounded-xl border border-warning/30 bg-warning/5 px-5 py-3.5">
              <p className="text-sm text-warning">
                <span className="font-medium">提示：</span>
                暂无简历证据，本次可以查看岗位要求。
                <Link to="/create" className="ml-1 font-semibold underline">
                  去填写信息 →
                </Link>
              </p>
            </div>
          )}
        </div>
      )}

      {currentView === 'streaming' && (
        <div className="mt-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">AI 正在分析...</h2>
            <StreamCancel onCancel={abort} />
          </div>

          <StreamProgress
            steps={streamSteps}
            completedKeys={progressive.completedKeys as string[]}
            currentKey={progressive.currentKey}
            progress={progressive.progress}
          />

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            {/* Target role */}
            {data.targetRole && (
              <p className="mb-4 text-sm text-ink-muted">
                目标岗位：<span className="font-medium text-ink">{data.targetRole}</span>
              </p>
            )}

            {/* Match Score */}
            {hasEvidence && progressive.fields.matchScore?.value != null && (
              <div className="animate-fade-up mb-6 flex items-center gap-5">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-3xl font-extrabold text-white shadow-lg shadow-primary/20">
                  <CountUpNumber value={progressive.fields.matchScore.value} />
                </div>
                <div>
                  <p className="text-xl font-bold text-ink">
                    AI 证据覆盖估算：
                    {progressive.fields.matchScore.value >= 80
                      ? '较充分'
                      : progressive.fields.matchScore.value >= 60
                        ? '部分覆盖'
                        : '证据较少'}
                  </p>
                  <p className="text-sm text-ink-muted">根据已填写的技能、项目和教育经历估算。</p>
                </div>
              </div>
            )}

            {/* Required Skills */}
            {progressive.fields.requiredSkills?.value &&
              progressive.fields.requiredSkills.value.length > 0 && (
                <div className="animate-fade-up mb-6" style={{ animationDelay: '100ms' }}>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    岗位要求技能
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[...new Set(progressive.fields.requiredSkills.value)].map((skill) => (
                      <div
                        key={skill}
                        className="rounded-xl bg-surface-warm px-3 py-2.5 text-sm text-ink-muted"
                      >
                        {skill}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Advantages */}
            {progressive.fields.advantages?.value &&
              progressive.fields.advantages.value.length > 0 && (
                <div className="animate-fade-up mb-6" style={{ animationDelay: '200ms' }}>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    你的优势
                  </h3>
                  <ul className="space-y-2">
                    {progressive.fields.advantages.value.map((a, i) => (
                      <li
                        key={i}
                        className="animate-fade-up flex items-start gap-2 text-sm text-ink-light"
                        style={{ animationDelay: `${i * 80}ms` }}
                      >
                        <span className="mt-0.5 text-success">✓</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            {/* Gaps */}
            {progressive.fields.gaps?.value && progressive.fields.gaps.value.length > 0 && (
              <div className="animate-fade-up" style={{ animationDelay: '300ms' }}>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  待补充证据
                </h3>
                <ul className="space-y-2">
                  {progressive.fields.gaps.value.map((g, i) => (
                    <li
                      key={i}
                      className="animate-fade-up flex items-start gap-2 text-sm text-ink-light"
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      <span className="mt-0.5 text-warning">!</span>
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Skeleton placeholders */}
            {progressive.fields.matchScore?.value == null && !progressive.isComplete && (
              <div>
                <div className="mb-2 h-3 w-16 rounded bg-border/60" />
                <div className="h-3 w-3/4 rounded bg-border/40" />
                <div className="mt-2 h-3 w-1/2 rounded bg-border/30" />
              </div>
            )}
          </div>
        </div>
      )}

      {currentView === 'error' && <ErrorState message={errorMsg} onRetry={handleAnalyze} />}

      {currentView === 'result' && result && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">分析结果</h2>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-card hover:text-ink"
            >
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182"
                />
              </svg>
              重新分析
            </button>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            {data.targetRole && (
              <p className="mb-3 text-sm text-ink-muted">
                目标岗位：<span className="font-medium text-ink">{data.targetRole}</span>
              </p>
            )}
            {hasEvidence ? (
              <div className="flex items-center gap-5">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-3xl font-extrabold text-white shadow-lg shadow-primary/20">
                  {result.matchScore}%
                </div>
                <div>
                  <p className="text-xl font-bold text-ink">
                    AI 证据覆盖估算：
                    {result.matchScore >= 80
                      ? '较充分'
                      : result.matchScore >= 60
                        ? '部分覆盖'
                        : '证据较少'}
                  </p>
                  <p className="text-sm text-ink-muted">
                    只按当前提供的技能和经历估算。简历中没有写到，不代表你不具备该能力。
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-muted">填写技能或经历后可查看简历证据覆盖估算。</p>
            )}
          </div>

          <KeywordCoverage result={result} />

          {result.advantages.length > 0 && (
            <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                你的优势
              </h3>
              <ul className="mt-4 space-y-2">
                {result.advantages.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-ink-light">
                    <span className="mt-0.5 text-success">✓</span>
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.gaps.length > 0 && (
            <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                待补充证据
              </h3>
              <ul className="mt-4 space-y-2">
                {result.gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-ink-light">
                    <span className="mt-0.5 text-warning">!</span>
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <button
              onClick={handleReset}
              className="rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-ink-muted transition hover:bg-card"
            >
              分析另一个岗位
            </button>
            <Link
              to="/create"
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              完善简历信息
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

function KeywordCoverage({ result }: { result: AnalyzeResult }) {
  const coverage = result.keywordCoverage
  if (!coverage) {
    return (
      <section className="workspace-panel p-6">
        <h3 className="text-base font-semibold text-ink">岗位要求技能</h3>
        <p className="mt-2 text-sm text-ink-muted">
          {[...new Set(result.requiredSkills)].join('、') || '未提取到明确技能'}
        </p>
      </section>
    )
  }

  return (
    <section className="workspace-panel p-5 sm:p-6" aria-labelledby="keyword-coverage">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="keyword-coverage" className="text-base font-semibold text-ink">
          岗位关键词核对
        </h3>
        {coverage.items.length > 0 && (
          <p className="text-sm font-semibold text-primary tabular-nums">
            已找到 {coverage.matched} / {coverage.items.length} 项
          </p>
        )}
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        {coverage.items.length > 0
          ? '逐项核对招聘原文中的关键词，并标出它在你填写的技能或项目中的位置。'
          : '暂未从招聘原文核实可逐项比对的关键词。'}
      </p>
      {coverage.items.length > 0 && (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {coverage.items.map(({ keyword, evidence }) => (
            <li
              key={keyword}
              className="grid gap-1 py-3 text-sm sm:grid-cols-[1fr_1fr] sm:items-start"
            >
              <span className="flex min-w-0 items-center gap-2 font-medium break-words text-ink">
                {evidence ? (
                  <CheckCircleIcon aria-hidden className="size-4 shrink-0 text-success" />
                ) : (
                  <CircleDashedIcon aria-hidden className="size-4 shrink-0 text-ink-muted" />
                )}
                <span className="min-w-0">{keyword}</span>
              </span>
              <span className="pl-6 break-words text-ink-muted sm:pl-0">
                {evidence
                  ? (evidence.source === 'skill' ? '技能栏 · ' : '项目 · ') +
                    (evidence.label || '未命名项目')
                  : '简历中未找到关键词'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
