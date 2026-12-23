import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type FormFieldProps = Omit<ComponentProps<'input'>, 'id' | 'name'> & {
  name: string
  label: string
  hint?: string
  error?: string
}

export function FormField({ name, label, hint, error, type = 'text', ...input }: Readonly<FormFieldProps>) {
  const [passwordVisible, setPasswordVisible] = useState(false)
  const isPassword = type === 'password'
  const VisibilityIcon = passwordVisible ? EyeOff : Eye
  const hintId = hint ? `${name}-hint` : undefined
  const descriptionId = error ? `${name}-error` : hintId

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="field-control" data-invalid={Boolean(error)}>
        <input
          {...input}
          id={name}
          name={name}
          type={isPassword && passwordVisible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptionId}
          required
        />
        {isPassword && (
          <button
            className="password-toggle"
            type="button"
            aria-label={`${passwordVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-controls={name}
            onClick={() => setPasswordVisible(!passwordVisible)}
            disabled={input.disabled}
          >
            <VisibilityIcon size={19} aria-hidden="true" />
          </button>
        )}
      </div>
      {error && <p id={descriptionId} className="field-error">{error}</p>}
      {!error && hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  )
}
