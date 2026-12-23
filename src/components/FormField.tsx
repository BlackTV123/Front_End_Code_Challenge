import { useState } from 'react'
import type { ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type FormFieldProps = Omit<ComponentProps<'input'>, 'id' | 'name'> & {
  name: string
  label: string
  hint?: string
  error?: string
}

export function FormField({ name, label, hint, error, type = 'text', ...input }: Readonly<FormFieldProps>) {
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const hintId = hint ? `${name}-hint` : undefined
  const description = error ? `${name}-error` : hintId

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="field-control" data-invalid={Boolean(error)}>
        <input
          {...input}
          id={name}
          name={name}
          type={password && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={description}
          required
        />
        {password && (
          <button
            className="password-toggle"
            type="button"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-controls={name}
            onClick={() => setVisible(!visible)}
            disabled={input.disabled}
          >
            {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
          </button>
        )}
      </div>
      {error ? <p id={`${name}-error`} className="field-error">{error}</p>
        : hint && <p id={`${name}-hint`} className="field-hint">{hint}</p>}
    </div>
  )
}
