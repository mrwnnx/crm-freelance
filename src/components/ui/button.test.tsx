import { render, screen } from '@testing-library/react'

import { Button } from './button'

describe('Button', () => {
  it('defaults to type="button"', () => {
    render(<Button>Enregistrer</Button>)
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toHaveAttribute('type', 'button')
  })

  it('shows the loading label and is disabled while loading', () => {
    render(<Button loading>Enregistrer</Button>)
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveTextContent('Enregistrement…')
  })
})
