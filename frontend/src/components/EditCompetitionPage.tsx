'use client'

import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import CompetitionForm from '@/components/CompetitionForm'
import Feedback from '@/components/Feedback'
import { api, apiErrorMessage, type Competicao } from '@/lib/api'
import { readSession } from '@/lib/session'

export default function EditCompetitionPage() {
  const params = useParams<{ id: string }>()
  const idParam = params?.id ?? ''
  const [item, setItem] = useState<Competicao | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const id = Number(idParam)
    if (!Number.isInteger(id) || id < 1) {
      setError('Competição não encontrada.')
      return
    }
    const session = readSession()
    void api.competicoes.buscar(id).then((competition) => {
      if (!session || (session.perfil !== 'ADMIN' && session.usuarioId !== competition.organizadorId)) {
        setError('Somente o organizador ou um administrador pode editar esta competição.')
        return
      }
      setItem(competition)
    }).catch((caught: unknown) => setError(apiErrorMessage(caught)))
  }, [idParam])

  if (error) return <Feedback message={error} />
  if (!item) return <p role="status" className="py-10 text-center text-sm text-[var(--muted)]">Carregando competição...</p>
  return <CompetitionForm initial={item} />
}