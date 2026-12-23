import { CircleAlert } from 'lucide-react'

export function FormAlert({ message }: Readonly<{ message: string }>) {
  if (!message) return null

  return (
    <p className="form-alert" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      {message}
    </p>
  )
}
