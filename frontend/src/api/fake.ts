import type { HealthResponse, QuizResponse, SummariseResponse } from './types'

// Example responses copied exactly from API.md.

export const fakeHealth: HealthResponse = { ok: true }

export const fakeSummarise: SummariseResponse = {
  summary:
    'Process scheduling decides which ready process gets the CPU next. The chapter compares FCFS, SJF, priority and round robin scheduling.',
  keyPoints: [
    { point: 'FCFS is simple but can cause the convoy effect.', page: 42 },
    {
      point: 'Round robin uses a fixed time quantum; too small a quantum increases context-switch overhead.',
      page: 47,
    },
  ],
}

export const fakeQuiz: QuizResponse = {
  questions: [
    {
      question: 'What is a context switch?',
      answer: 'Saving the state of one process and loading the state of another.',
      page: 44,
    },
    { question: 'Is round robin preemptive or non-preemptive?', answer: 'Preemptive.', page: 47 },
  ],
}
