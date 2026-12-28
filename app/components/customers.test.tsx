// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithIntl } from '@/test/renderWithIntl'

// Stabile Objekte wie in der echten App - sonst laedt die Liste bei jedem Rendern neu
const router = { push: vi.fn(), back: vi.fn() }
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/customers',
  useSearchParams: () => new URLSearchParams(''),
}))
const auth = { isAdmin: false }
vi.mock('@/lib/auth/AuthProvider', () => ({ useAuth: () => auth }))
const org = {
  organizations: [{ id: 'org-1', name: '3xGermann' }],
  selectedOrgId: 'org-1',
  setSelectedOrgId: vi.fn(),
  canManageSelectedOrganization: true,
}
vi.mock('@/lib/contexts/OrganizationContext', () => ({ useOrganization: () => org }))
vi.mock('@/lib/api/url', () => ({ getApiBaseUrlOrNull: () => 'https://api.test' }))
vi.mock('@/lib/api/customers', () => ({
  getCustomers: () =>
    Promise.resolve([
      { id: 'c1', organizationId: 'org-1', number: 10, name: 'Ruch', openProjectCount: 1, projectCount: 3 },
      { id: 'c2', organizationId: 'org-1', number: 17, name: 'Zürcher', openProjectCount: 0, projectCount: 0 },
    ]),
}))

import Customers from './customers'

describe('Kundenliste', () => {
  it('zeigt pro Kunde offene zu allen Projekten', async () => {
    renderWithIntl(<Customers />)
    const ruch = (await screen.findByText('Ruch')).closest('button')!
    expect(ruch.textContent).toContain('1 von 3 offen')
    const zuercher = screen.getByText('Zürcher').closest('button')!
    expect(zuercher.textContent).toContain('Keine Projekte')
  })
})
