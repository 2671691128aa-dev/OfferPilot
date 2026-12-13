import type { ResumeFormData } from './storage'

function markdownText(value: string): string {
  return value
    .trim()
    .replace(/[\r\n]+/g, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[\\`*_[\]#!|~]/g, '\\$&')
}

function paragraphs(value: string): string {
  return value
    .split(/\r?\n/)
    .map(markdownText)
    .filter(Boolean)
    .map((line) =>
      line.replace(/^(?:[-+]\s|[0-9]+[.)]\s)/, (marker) => marker.replace(/[-+.)]/, '\\$&')),
    )
    .join('\n\n')
}

export function buildResumeMarkdown(data: ResumeFormData & { aiSummary?: string }): string {
  const { profile, education, targetRole, skills, projects, aiSummary } = data
  const sections = ['# ' + markdownText(profile.name)]
  const contact = [profile.email, profile.location].map(markdownText).filter(Boolean).join(' · ')
  if (contact) sections.push(contact)
  if (targetRole.trim()) sections.push('目标岗位：' + markdownText(targetRole))
  if (aiSummary?.trim()) sections.push('## 个人简介\n\n' + paragraphs(aiSummary))

  const school = [education.school, education.major, education.degree]
    .map(markdownText)
    .filter(Boolean)
  const dates = [education.startDate, education.endDate]
    .map(markdownText)
    .filter(Boolean)
    .join(' – ')
  if (school.length || dates) {
    sections.push(['## 教育经历', school.join(' · '), dates].filter(Boolean).join('\n\n'))
  }

  const skillText = skills.map(markdownText).filter(Boolean)
  if (skillText.length) sections.push('## 技能\n\n' + skillText.join('、'))

  if (projects.length) {
    const entries = projects.map((project) =>
      [
        '### ' + (markdownText(project.name) || '未命名项目'),
        project.technology.trim() && '技术栈：' + markdownText(project.technology),
        paragraphs(project.description),
        project.role.trim() && '个人职责：' + paragraphs(project.role),
      ]
        .filter(Boolean)
        .join('\n\n'),
    )
    sections.push(['## 项目经历', ...entries].join('\n\n'))
  }

  return sections.join('\n\n') + '\n'
}
