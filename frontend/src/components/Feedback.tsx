interface FeedbackProps {
  type?: 'success' | 'error'
  message: string
}

export default function Feedback({ type = 'success', message }: FeedbackProps) {
  if (!message) return null
  return (
    <div
      role="alert"
      className={`mb-5 rounded-lg border px-4 py-3 text-sm ${
        type === 'error'
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      {message}
    </div>
  )
}
