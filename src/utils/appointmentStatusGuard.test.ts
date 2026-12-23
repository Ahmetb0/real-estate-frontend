import { describe, expect, it } from 'vitest'
import {
  canCancelAppointment,
  canCompleteAppointment,
  canConfirmAppointment,
  canTransitionStatus,
  getAllowedNextStatuses,
  getAppointmentActionGuards,
  isTerminalStatus,
} from './appointmentStatusGuard'
import type { AppointmentStatus } from './appointmentStatusGuard'

describe('appointmentStatusGuard', () => {
  describe('canTransitionStatus', () => {
    it('allows Pending to transition to Confirmed or Cancelled only', () => {
      expect(canTransitionStatus('Pending', 'Confirmed')).toBe(true)
      expect(canTransitionStatus('Pending', 'Cancelled')).toBe(true)
      expect(canTransitionStatus('Pending', 'Completed')).toBe(false)
      expect(canTransitionStatus('Pending', 'Pending')).toBe(false)
    })

    it('allows Confirmed to transition to Completed or Cancelled only', () => {
      expect(canTransitionStatus('Confirmed', 'Completed')).toBe(true)
      expect(canTransitionStatus('Confirmed', 'Cancelled')).toBe(true)
      expect(canTransitionStatus('Confirmed', 'Pending')).toBe(false)
      expect(canTransitionStatus('Confirmed', 'Confirmed')).toBe(false)
    })

    it('forbids any transition from terminal statuses Cancelled and Completed', () => {
      const allStatuses: AppointmentStatus[] = [
        'Pending',
        'Confirmed',
        'Cancelled',
        'Completed',
      ]

      for (const next of allStatuses) {
        expect(canTransitionStatus('Cancelled', next)).toBe(false)
        expect(canTransitionStatus('Completed', next)).toBe(false)
      }
    })
  })

  describe('getAllowedNextStatuses', () => {
    it('returns the exact allowed next statuses for each status', () => {
      expect(getAllowedNextStatuses('Pending')).toEqual([
        'Confirmed',
        'Cancelled',
      ])
      expect(getAllowedNextStatuses('Confirmed')).toEqual([
        'Completed',
        'Cancelled',
      ])
      expect(getAllowedNextStatuses('Cancelled')).toEqual([])
      expect(getAllowedNextStatuses('Completed')).toEqual([])
    })
  })

  describe('isTerminalStatus', () => {
    it('identifies Cancelled and Completed as terminal statuses', () => {
      expect(isTerminalStatus('Pending')).toBe(false)
      expect(isTerminalStatus('Confirmed')).toBe(false)
      expect(isTerminalStatus('Cancelled')).toBe(true)
      expect(isTerminalStatus('Completed')).toBe(true)
    })
  })

  describe('button action guards', () => {
    it('enables confirm and cancel only for Pending', () => {
      expect(canConfirmAppointment('Pending')).toBe(true)
      expect(canCancelAppointment('Pending')).toBe(true)
      expect(canCompleteAppointment('Pending')).toBe(false)
      expect(getAppointmentActionGuards('Pending')).toEqual({
        canConfirm: true,
        canCancel: true,
        canComplete: false,
        isTerminal: false,
      })
    })

    it('enables cancel and complete only for Confirmed', () => {
      expect(canConfirmAppointment('Confirmed')).toBe(false)
      expect(canCancelAppointment('Confirmed')).toBe(true)
      expect(canCompleteAppointment('Confirmed')).toBe(true)
      expect(getAppointmentActionGuards('Confirmed')).toEqual({
        canConfirm: false,
        canCancel: true,
        canComplete: true,
        isTerminal: false,
      })
    })

    it('disables all action buttons for Cancelled and Completed', () => {
      for (const status of ['Cancelled', 'Completed'] as const) {
        expect(canConfirmAppointment(status)).toBe(false)
        expect(canCancelAppointment(status)).toBe(false)
        expect(canCompleteAppointment(status)).toBe(false)
        expect(getAppointmentActionGuards(status)).toEqual({
          canConfirm: false,
          canCancel: false,
          canComplete: false,
          isTerminal: true,
        })
      }
    })
  })
})
