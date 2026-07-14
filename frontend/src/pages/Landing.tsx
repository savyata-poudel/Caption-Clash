import { Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Disc3, Camera, Users, Trophy } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { GradientText } from '@/components/ui/GradientText'
import { FloatingParticles } from '@/components/ui/FloatingParticles'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import heroImg from '@/assets/hero.png'

const FEATURES = [
  { icon: Disc3, title: 'Spin the wheel', description: '12 challenge types — funny, dramatic, scary, and more.' },
  { icon: Camera, title: 'Caption it', description: 'React to a photo with the funniest line you can write.' },
  { icon: Users, title: 'Battle friends', description: 'Create a room, share a code or QR, play live.' },
  { icon: Trophy, title: 'Climb the ranks', description: 'Earn XP, unlock achievements, top the leaderboard.' },
]

export default function Landing() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background-light dark:bg-background-dark">
      <div className="absolute inset-0 bg-gradient-hero" aria-hidden />
      <FloatingParticles />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 md:px-10">
        <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          🎡 <GradientText as="span">Spin &amp; Snap</GradientText>
        </span>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Log in
            </Button>
          </Link>
          <Link to="/register">
            <Button size="sm">Sign up</Button>
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-6 pb-24 pt-8 text-center md:pt-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <img src={heroImg} alt="" width={140} height={148} className="mx-auto mb-6 drop-shadow-glow-purple" />
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-6xl">
            Spin. Snap. <GradientText as="span">Go viral.</GradientText>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-slate-600 dark:text-slate-300 md:text-lg">
            The caption battle game your group chat has been missing. Spin a wheel, get a challenge, caption a
            photo, and see who's funniest.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register">
              <Button size="lg">Play for free</Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline">
                I have an account
              </Button>
            </Link>
          </div>
        </motion.div>

        <div className="mt-20 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, description }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 * i }}
            >
              <GlassPanel className="flex h-full flex-col items-center gap-3 p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-purple-pink text-white shadow-glow-sm">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{description}</p>
              </GlassPanel>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  )
}
