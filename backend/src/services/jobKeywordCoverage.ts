import { skillTaxonomy } from '../data/skillTaxonomy'
import type { z } from 'zod'
import type { analyzeJobRequestSchema } from '../schemas/ai'

type JobInput = z.infer<typeof analyzeJobRequestSchema>

const normalize = (value: string) =>
  value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')
const compact = (value: string) => value.replace(/[\s.-]/g, '')

// The taxonomy also contains related technologies. Only spelling variations
// and explicit abbreviations belong in a literal keyword check.
const spellings = new Map<string, Set<string>>()
for (const { categories } of skillTaxonomy) {
  for (const { skills } of categories) {
    for (const { name, alternatives } of skills) {
      const canonical = normalize(name)
      const forms = spellings.get(canonical) ?? new Set([canonical])
      for (const alias of alternatives.map(normalize)) {
        if (compact(alias) === compact(canonical)) forms.add(alias)
      }
      spellings.set(canonical, forms)
    }
  }
}
for (const [name, aliases] of Object.entries({
  javascript: ['js'],
  typescript: ['ts'],
  react: ['reactjs', 'react.js'],
  vue: ['vuejs', 'vue.js', 'vue3', 'vue 3'],
  'node.js': ['nodejs'],
  'next.js': ['nextjs'],
  postgresql: ['postgres'],
})) {
  const forms = spellings.get(name) ?? new Set([name])
  aliases.forEach((alias) => forms.add(alias))
  spellings.set(name, forms)
}

const canonicalByForm = new Map(
  [...spellings].flatMap(([canonical, forms]) =>
    [...forms].map((form) => [form, canonical] as const),
  ),
)

function matchKeyword(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
  // Keep Latin identifiers whole while allowing keywords next to Chinese text.
  const prefix = /^[a-z0-9_+#]/.test(term) ? '(?<![a-z0-9_+#])(?<![a-z0-9][.-])' : ''
  const suffix = /[a-z0-9_+#]$/.test(term) ? '(?![a-z0-9_+#]|[.-][a-z0-9])' : ''
  return new RegExp(prefix + escaped + suffix).test(text)
}

export function checkJobKeywords(input: JobInput, requiredSkills: string[]) {
  const jd = normalize(input.jd)
  const declaredSkills = input.userSkills.map((skill) => ({
    label: skill.trim(),
    text: normalize(skill),
  }))
  const projects = (input.candidate?.projects ?? []).map((project) => ({
    label: project.name.trim(),
    technology: normalize(project.technology ?? ''),
    description: normalize([project.description, project.role].filter(Boolean).join('\n')),
  }))
  const seen = new Set<string>()
  const items: Array<{
    keyword: string
    evidence: { source: 'skill' | 'project'; label: string } | null
  }> = []

  for (const rawSkill of requiredSkills.slice(0, 60)) {
    const keyword = rawSkill.trim()
    if (!keyword || keyword.length > 100) continue
    const term = normalize(keyword)
    const canonical = canonicalByForm.get(term) ?? term
    if (seen.has(canonical)) continue
    const forms = [...(spellings.get(canonical) ?? [term])]
    if (!forms.some((form) => matchKeyword(jd, form))) continue

    seen.add(canonical)
    const skill = declaredSkills.find(({ text }) => forms.includes(text))
    const project = projects.find(({ technology, description }) =>
      forms.some((form) => matchKeyword(technology, form) || matchKeyword(description, form)),
    )
    items.push({
      keyword,
      evidence: skill
        ? { source: 'skill', label: skill.label }
        : project
          ? { source: 'project', label: project.label }
          : null,
    })
  }

  return { matched: items.filter((item) => item.evidence !== null).length, items }
}
