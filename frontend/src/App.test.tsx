import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { fetchStoryById, generateTests } from './api'

vi.mock('./api', () => ({
  fetchStoryById: vi.fn(),
  generateTests: vi.fn()
}))

const generatedResponse = {
  cases: [{
    id: 'TC-001',
    title: 'Save a note',
    steps: ['Enter note details'],
    expectedResult: 'The note is saved',
    category: 'Positive'
  }],
  promptTokens: 0,
  completionTokens: 0
}

describe('story input and test generation', () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(generateTests).mockResolvedValue(generatedResponse)
  })

  it('shows Summary between Story Title and Description as an optional field', () => {
    render(<App />)

    const summary = screen.getByLabelText('Summary')
    const storyTitle = screen.getByLabelText(/Story Title/)
    const description = screen.getByLabelText('Description')

    expect(summary.getAttribute('placeholder')).toBe('Short summary of the story (optional)...')
    expect((summary as HTMLInputElement).required).toBe(false)
    expect(storyTitle.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(summary.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('sends a filled summary with the existing required story fields', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(/Story Title/), 'Create a note')
    await user.type(screen.getByLabelText('Summary'), 'Record doctor activities')
    await user.type(screen.getByLabelText(/Acceptance Criteria/), 'A note can be saved')
    await user.click(screen.getByRole('button', { name: /Generate Test Cases/ }))

    await waitFor(() => expect(generateTests).toHaveBeenCalledWith(expect.objectContaining({
      storyTitle: 'Create a note',
      summary: 'Record doctor activities',
      acceptanceCriteria: 'A note can be saved'
    })))
    expect(await screen.findByText('Generated Test Cases')).toBeTruthy()
    expect(screen.getByText('Save a note')).toBeTruthy()
  })

  it('allows generation with an empty summary after fetching a Jira story', async () => {
    vi.mocked(fetchStoryById).mockResolvedValue({
      storyId: 'SCRUM-14',
      storyTitle: 'Doctor Activities Doctor Note',
      description: 'Add a note for activities',
      acceptanceCriteria: 'A note can be saved',
      additionalInfo: 'Type: Story'
    })
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Story ID'), 'SCRUM-14')
    await user.click(screen.getByRole('button', { name: 'Fetch', hidden: false }))

    await waitFor(() => expect(fetchStoryById).toHaveBeenCalledWith('SCRUM-14'))
    expect((screen.getByLabelText('Summary') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText(/Story Title/) as HTMLInputElement).value).toBe('Doctor Activities Doctor Note')

    fireEvent.submit(screen.getByLabelText(/Story Title/).closest('form')!)

    await waitFor(() => expect(generateTests).toHaveBeenCalledWith(expect.objectContaining({
      storyTitle: 'Doctor Activities Doctor Note',
      summary: '',
      acceptanceCriteria: 'A note can be saved'
    })))
  })
})