import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthPage } from './AuthPage'

describe('AuthPage', () => {
  afterEach(() => {
    cleanup()
  })

  it('shows password requirements and validates minimum length on register', () => {
    const registerUser = vi.fn()
    render(
      <AuthPage
        onAuthSuccess={vi.fn()}
        registerUser={registerUser}
        loginUser={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Register' }))

    expect(
      screen.getByText(/must be at least 8 characters/i),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Full Name'), {
      target: { value: 'Jane Doe' },
    })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jane@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: '12345' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Password must be at least 8 characters.',
    )
    expect(registerUser).not.toHaveBeenCalled()
  })

  it('sends role "Customer" and surfaces API error messages on failed registration', async () => {
    const registerUser = vi
      .fn()
      .mockRejectedValue(new ApiError(409, 'Email is already registered.'))

    render(
      <AuthPage
        onAuthSuccess={vi.fn()}
        registerUser={registerUser}
        loginUser={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Register' }))
    fireEvent.change(screen.getByLabelText('Full Name'), {
      target: { value: 'Jane Doe' },
    })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jane@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'Password123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))

    await waitFor(() => {
      expect(registerUser).toHaveBeenCalledWith({
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
        role: 'Customer',
      })
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Email is already registered.',
      )
    })
  })

  describe('error messages', () => {
    function submitLogin(error: unknown) {
      const onAuthSuccess = vi.fn()
      render(
        <AuthPage
          onAuthSuccess={onAuthSuccess}
          loginUser={vi.fn().mockRejectedValue(error)}
          registerUser={vi.fn()}
        />,
      )
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'jane@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'Password123!' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))
      return onAuthSuccess
    }

    it('does not reveal which credential was wrong on sign in', async () => {
      const onAuthSuccess = submitLogin(
        new ApiError(
          401,
          'Authentication required. Please sign in and try again.',
        ),
      )

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Email or password is incorrect.',
      )
      expect(onAuthSuccess).not.toHaveBeenCalled()
    })

    it('explains that the server cannot be reached', async () => {
      submitLogin(new TypeError('Failed to fetch'))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'The server could not be reached. Please try again.',
      )
    })

    it('explains that the email is already registered', async () => {
      render(
        <AuthPage
          onAuthSuccess={vi.fn()}
          loginUser={vi.fn()}
          registerUser={vi
            .fn()
            .mockRejectedValue(
              new ApiError(409, 'This request conflicts with existing data.'),
            )}
        />,
      )
      fireEvent.click(screen.getByRole('tab', { name: 'Register' }))
      fireEvent.change(screen.getByLabelText('Full Name'), {
        target: { value: 'Jane Doe' },
      })
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'jane@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'Password123!' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Create Account' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Email is already registered.',
      )
    })
  })
})
