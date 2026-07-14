import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search as SearchIcon } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { useDebounce } from '@/hooks/useDebounce'
import { searchApi } from '@/services/searchApi'
import type { SearchType } from '@/services/searchApi'
import { CHALLENGE_TYPE_META } from '@/lib/constants'
import { cn } from '@/lib/utils'

const TABS: { value: SearchType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'users', label: 'Users' },
  { value: 'captions', label: 'Captions' },
  { value: 'challenges', label: 'Challenges' },
]

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [tab, setTab] = useState<SearchType | 'all'>('all')
  const debouncedQuery = useDebounce(query, 350)

  useEffect(() => {
    setSearchParams(debouncedQuery ? { q: debouncedQuery } : {}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery])

  const { data: results, isLoading } = useQuery({
    queryKey: ['search', debouncedQuery, tab],
    queryFn: () => searchApi.search(debouncedQuery, tab === 'all' ? undefined : tab).then((r) => r.data),
    enabled: debouncedQuery.trim().length > 0,
  })

  const hasResults =
    !!results && ((results.users?.length ?? 0) + (results.captions?.length ?? 0) + (results.challenges?.length ?? 0) > 0)

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 py-8 md:p-6">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users, captions, challenges…"
          className="w-full rounded-2xl border border-black/10 bg-black/5 py-3 pl-12 pr-4 text-sm outline-none transition focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
        />
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              tab === value
                ? 'bg-gradient-purple-pink text-white shadow-glow-sm'
                : 'bg-black/5 text-slate-600 hover:bg-black/10 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {!debouncedQuery.trim() ? (
        <EmptyState icon={<SearchIcon className="h-6 w-6" />} title="Start typing to search" />
      ) : isLoading ? (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      ) : !hasResults ? (
        <EmptyState title="No results" description={`Nothing matched "${debouncedQuery}".`} />
      ) : (
        <div className="space-y-5">
          {results?.users && results.users.length > 0 && (
            <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
              {results.users.map((u) => (
                <Link
                  key={u.id}
                  to={`/profile/${u.username}`}
                  className="flex items-center gap-3 rounded-2xl p-3 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Avatar src={u.avatarUrl} name={u.username} size="sm" />
                  <span className="font-semibold text-slate-900 dark:text-white">{u.username}</span>
                  <Badge className="ml-auto" variant="purple">
                    Lvl {u.level}
                  </Badge>
                </Link>
              ))}
            </Card>
          )}

          {results?.captions && results.captions.length > 0 && (
            <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
              {results.captions.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-3">
                  <Avatar src={c.author?.avatarUrl} name={c.author?.username ?? '?'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{c.text}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">@{c.author?.username}</p>
                  </div>
                </div>
              ))}
            </Card>
          )}

          {results?.challenges && results.challenges.length > 0 && (
            <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
              {results.challenges.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-3">
                  <span className="text-xl">{CHALLENGE_TYPE_META[c.type]?.icon}</span>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{c.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{c.description}</p>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
