// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl } from '@/test/renderWithIntl'

const router = { push: vi.fn() }
vi.mock('next/navigation', () => ({ useRouter: () => router }))
// Stabile Objekte wie in der echten App - sonst laedt die Seite bei jedem Rendern neu
const auth = { supabaseUser: { id: 'u1' }, loading: false }
vi.mock('@/lib/auth/AuthProvider', () => ({ useAuth: () => auth }))
vi.mock('@/lib/notifications/pushSubscription', () => ({
  ensurePushSubscription: vi.fn().mockResolvedValue(undefined),
  PushPermissionError: class extends Error {},
}))

const updateReminderSettings = vi.fn()
vi.mock('@/lib/api/notifications', () => ({
  getReminderSettings: () =>
    Promise.resolve({ userId: 'u1', enabled: true, reminderTime: '17:30', timezone: 'Europe/Zurich', weekdays: [1, 2, 3, 4, 5] }),
  updateReminderSettings: (...args: unknown[]) => updateReminderSettings(...args),
}))

import RemindersPage from './page'

describe('Erfassungserinnerung - Wochentage', () => {
  beforeEach(() => {
    updateReminderSettings.mockReset().mockResolvedValue({})
    // Push wird in jsdom nicht unterstuetzt - fuer die Seite so tun als ob
    Object.assign(window, { PushManager: class {}, Notification: class {} })
    Object.defineProperty(navigator, 'serviceWorker', { value: {}, configurable: true })
  })

  it('zeigt Mo-Fr gewaehlt und speichert zusaetzlich den Samstag', async () => {
    renderWithIntl(<RemindersPage />)
    const saturday = await screen.findByRole('button', { name: 'Samstag' })
    expect(screen.getByRole('button', { name: 'Montag' }).getAttribute('aria-pressed')).toBe('true')
    expect(saturday.getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(saturday)
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(updateReminderSettings).toHaveBeenCalledWith(true, '17:30', [1, 2, 3, 4, 5, 6]))
  })

  it('verhindert das Speichern ohne Wochentag', async () => {
    renderWithIntl(<RemindersPage />)
    for (const day of ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag']) {
      fireEvent.click(await screen.findByRole('button', { name: day }))
    }
    expect(screen.getByText('Wähle mindestens einen Tag aus.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Speichern' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
