import { useState, type ChangeEvent, type SubmitEvent } from 'react'
import { validateCredentials, type AuthMode, type FieldErrors } from '../../shared/auth.ts'
import { AuthError } from '../auth/api.ts'
import { useAuth } from '../auth/context.ts'

const emptyForm = { name: '', email: '', password: '', confirmation: '' }
type FormValues = typeof emptyForm
type Field = keyof FormValues

function validateForm(values: FormValues, mode: AuthMode) {
  const errors = validateCredentials(values, mode)
  if (mode === 'login') return errors

  if (!values.confirmation) {
    errors.confirmation = 'Confirm your password.'
  } else if (values.confirmation !== values.password) {
    errors.confirmation = 'Passwords do not match.'
  }
  return errors
}

export function useAuthForm(mode: AuthMode, onFieldInteraction: () => void) {
  const { login, register } = useAuth()
  const [values, setValues] = useState(emptyForm)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState('')
  const [isSubmitting, setSubmitting] = useState(false)

  function fieldProps(name: Field) {
    return {
      name,
      value: values[name],
      error: errors[name],
      disabled: isSubmitting,
      onClick: onFieldInteraction,
      onChange(event: ChangeEvent<HTMLInputElement>) {
        onFieldInteraction()
        const value = event.currentTarget.value
        setValues(current => ({ ...current, [name]: value }))
        setErrors(current => ({ ...current, [name]: undefined }))
        setMessage('')
      },
    }
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setMessage('')
    const fieldErrors = validateForm(values, mode)
    setErrors(fieldErrors)
    const [firstInvalidField] = Object.keys(fieldErrors)
    if (firstInvalidField) {
      const input = event.currentTarget.elements.namedItem(firstInvalidField)
      if (input instanceof HTMLInputElement) input.focus()
      return
    }

    setSubmitting(true)
    const { name, email, password } = values
    try {
      if (mode === 'register') {
        await register({ name, email, password })
      } else {
        await login({ email, password })
      }
    } catch (error) {
      if (error instanceof AuthError) {
        setErrors(error.fields ?? {})
        setMessage(error.message)
      } else {
        setMessage('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return { fieldProps, handleSubmit, isSubmitting, message }
}
