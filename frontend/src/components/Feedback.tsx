export default function Feedback({
  message,
  variant = 'error',
}: {
  message: string
  variant?: 'error' | 'success' | 'info'
}) {
  if (!message) return null
  const styles = {
    error: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-green-200 bg-green-50 text-green-900',
    info: 'border-[#dfe8df] bg-[#f7faf6] text-[#52655b]',
  }
  return (
    <p role={variant === 'error' ? 'alert' : 'status'} className={`rounded-md border px-4 py-3 text-sm ${styles[variant]}`}>
      {message}
    </p>
  )
}