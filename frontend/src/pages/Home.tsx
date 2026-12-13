import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownIcon } from '@phosphor-icons/react/dist/csr/ArrowDown'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { FileTextIcon } from '@phosphor-icons/react/dist/csr/FileText'
import { ListChecksIcon } from '@phosphor-icons/react/dist/csr/ListChecks'
import { PencilLineIcon } from '@phosphor-icons/react/dist/csr/PencilLine'
import { SparkleIcon } from '@phosphor-icons/react/dist/csr/Sparkle'
import { TargetIcon } from '@phosphor-icons/react/dist/csr/Target'

const tools = [
  {
    title: '生成简历',
    description: '整理教育经历、技能和项目，生成可编辑的实习简历。',
    to: '/create',
    icon: FileTextIcon,
  },
  {
    title: '优化表达',
    description: '检查已有简历中的信息缺口，把个人贡献写得更具体。',
    to: '/optimize',
    icon: PencilLineIcon,
  },
  {
    title: '分析岗位',
    description: '粘贴岗位描述，查看招聘要求和简历里已有的证据。',
    to: '/analyze',
    icon: TargetIcon,
  },
]

export default function Home() {
  const [showOriginal, setShowOriginal] = useState(false)

  return (
    <div className="landing">
      <section className="landing-hero page-width" aria-labelledby="landing-title">
        <div>
          <div className="landing-label">
            <span /> 给大学生的实习简历助手
          </div>
          <h1 id="landing-title">
            把你的经历
            <br />
            写成一份好简历<span>。</span>
          </h1>
          <p className="landing-intro">
            从课程作业到独立项目，OfferPilot 帮你讲清楚自己做过什么，再对照目标岗位完善简历。
          </p>
          <div className="landing-actions">
            <Link to="/create" className="ui-button ui-button-primary">
              开始写简历 <ArrowRightIcon size={18} />
            </Link>
            <a href="#resume-example" className="ui-button ui-button-secondary">
              查看示例 <ArrowDownIcon size={16} />
            </a>
          </div>
          <div className="landing-steps" aria-label="简历制作流程">
            <span>
              <PencilLineIcon size={16} /> 填写经历
            </span>
            <ArrowRightIcon size={12} aria-hidden />
            <span>
              <SparkleIcon size={16} /> AI 改写
            </span>
            <ArrowRightIcon size={12} aria-hidden />
            <span>
              <FileTextIcon size={16} /> 保存 PDF
            </span>
          </div>
        </div>

        <div id="resume-example" className="example-stage">
          <div className="example-window">
            <div className="example-toolbar">
              <div>
                <FileTextIcon size={17} weight="duotone" />
                <span>简历示例</span>
              </div>
              <div className="example-toggle" role="group" aria-label="切换示例版本">
                <button
                  type="button"
                  aria-pressed={showOriginal}
                  onClick={() => setShowOriginal(true)}
                >
                  原始经历
                </button>
                <button
                  type="button"
                  aria-pressed={!showOriginal}
                  onClick={() => setShowOriginal(false)}
                >
                  AI 改写
                </button>
              </div>
            </div>
            <article className="example-paper" aria-label="简历示例内容">
              <div className="example-profile">
                <span className="example-initial" aria-hidden>
                  林
                </span>
                <div>
                  <h2>林知夏</h2>
                  <p>计算机科学与技术 · 本科</p>
                </div>
              </div>
              <div className="example-section">
                <div className="example-section-label">项目经历</div>
                <h3>校园二手交易平台</h3>
                <p className="example-description" aria-live="polite">
                  {showOriginal
                    ? '做了个校园二手交易网站，用 React 和 TypeScript 写了商品列表和分类筛选。'
                    : '负责校园二手交易平台的商品列表，使用 React 和 TypeScript 实现商品展示与分类筛选。'}
                </p>
                <div className="example-skills">
                  <span>React</span>
                  <span>TypeScript</span>
                </div>
              </div>
            </article>
          </div>
          <div className="example-note">
            <span className="example-note-icon">
              <CheckCircleIcon size={22} />
            </span>
            <div>
              <strong>目标岗位</strong>
              <span>前端开发实习</span>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="landing-tools page-width" aria-labelledby="features-title">
        <div className="landing-tools-heading">
          <h2 id="features-title">从你手头的材料开始</h2>
          <span>
            <ListChecksIcon size={19} /> 简历工作台
          </span>
        </div>
        <div className="landing-tool-grid">
          {tools.map(({ title, description, to, icon: Icon }) => (
            <Link key={to} to={to} className="landing-tool">
              <span className="landing-tool-icon">
                <Icon size={23} weight="duotone" />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
              <ArrowRightIcon className="landing-tool-arrow" size={19} aria-hidden />
            </Link>
          ))}
        </div>
      </section>
      <p className="page-width landing-privacy">
        账号和简历保存在 Supabase。你提交 AI 功能时，相关输入会发送给 DeepSeek
        处理。登录后可清除简历数据或删除账号。
      </p>
    </div>
  )
}
