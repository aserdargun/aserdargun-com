import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRouter } from './AppRouter'

function CurrentAddress() {
  const { pathname, search, hash } = useLocation()
  return <output data-testid="address">{pathname}{search}{hash}</output>
}

describe('localized portfolio entry', () => {
  it.each(['tr', 'en'])('keeps %s, the selected stage and fragment', async (locale) => {
    render(
      <MemoryRouter basename="/ctx" initialEntries={[`/ctx/${locale}/?stage=memory#main`]}>
        <AppRouter />
        <CurrentAddress />
      </MemoryRouter>
    )
    await waitFor(() => expect(screen.getByTestId('address').textContent).toBe(`/${locale}/pipeline?stage=memory#main`))
  })
})
