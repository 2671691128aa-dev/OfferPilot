import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'

interface StepProgressProps {
  currentStep: number
  steps: string[]
}

export default function StepProgress({ currentStep, steps }: StepProgressProps) {
  return (
    <ol className="workspace-steps" aria-label="简历填写进度">
      {steps.map((label, index) => {
        const number = index + 1
        return (
          <li key={label} aria-current={number === currentStep ? 'step' : undefined}>
            <span className="workspace-step-number" aria-hidden>
              {number < currentStep ? <CheckIcon size={14} weight="bold" /> : number}
            </span>
            <span className="workspace-step-label">{label}</span>
            {number < currentStep && <span className="sr-only">已完成</span>}
          </li>
        )
      })}
    </ol>
  )
}
