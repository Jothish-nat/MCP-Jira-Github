import { describe, expect, it } from 'vitest'
import { buildPrompt } from './prompt'
import { GenerateRequestSchema } from './schemas'

describe('optional story summary', () => {
  it('accepts a summary while preserving required story fields', () => {
    const result = GenerateRequestSchema.safeParse({
      storyTitle: 'Create a note',
      summary: 'A short overview',
      acceptanceCriteria: 'A note can be saved'
    })

    expect(result.success).toBe(true)
  })

  it('accepts requests without a summary', () => {
    const result = GenerateRequestSchema.safeParse({
      storyTitle: 'Create a note',
      acceptanceCriteria: 'A note can be saved'
    })

    expect(result.success).toBe(true)
  })

  it('includes a non-empty summary section in the AI prompt', () => {
    const prompt = buildPrompt({
      storyTitle: 'Create a note',
      summary: '  Record doctor activities  ',
      acceptanceCriteria: 'A note can be saved'
    })

    expect(prompt).toContain('Summary:\nRecord doctor activities')
    expect(prompt).toContain('Acceptance Criteria:\nA note can be saved')
  })

  it.each([undefined, '', '   '])('omits empty summary content (%s)', summary => {
    const prompt = buildPrompt({
      storyTitle: 'Create a note',
      summary,
      acceptanceCriteria: 'A note can be saved'
    })

    expect(prompt).not.toContain('Summary:')
    expect(prompt).toContain('Acceptance Criteria:\nA note can be saved')
  })
})