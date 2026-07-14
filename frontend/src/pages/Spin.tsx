import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SpinWheel } from '@/components/wheel/SpinWheel'
import { useChallengeList, useSpin } from '@/hooks/useSpin'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import { CHALLENGE_TYPE_META } from '@/lib/constants'
import type { SpinResult } from '@/types'

export default function Spin() {
  const navigate = useNavigate()
  const { data: segments, isLoading } = useChallengeList()
  const spin = useSpin()
  const [spinToken, setSpinToken] = useState(0)
  const [result, setResult] = useState<SpinResult | null>(null)
  const [landed, setLanded] = useState(false)

  async function handleSpin() {
    setLanded(false)
    try {
      const data = await spin.mutateAsync()
      setResult(data)
      setSpinToken((t) => t + 1)
    } catch {
      // toast handled in useSpin
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 p-4 py-10 md:p-6">
      <div className="text-center">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Spin the Wheel</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Land on a challenge, then caption a photo to match.
        </p>
      </div>

      {isLoading || !segments ? (
        <div className="flex h-96 items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : (
        <SpinWheel segments={segments} spinToken={spinToken} result={result} onLanded={() => setLanded(true)} />
      )}

      <Button size="lg" onClick={handleSpin} isLoading={spin.isPending} disabled={!segments?.length}>
        {result ? 'Spin again' : 'Spin'}
      </Button>

      {result && landed && (
        <Card className="w-full animate-pop-in p-5 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">You landed on</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            {CHALLENGE_TYPE_META[result.challenge.type]?.icon} {result.challenge.title}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{result.challenge.description}</p>
          <Button className="mt-4" fullWidth onClick={() => navigate(`/caption?challengeId=${result.challenge.id}`)}>
            Caption a photo →
          </Button>
        </Card>
      )}
    </div>
  )
}
