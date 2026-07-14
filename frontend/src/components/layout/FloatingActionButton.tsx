import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Disc3 } from 'lucide-react'

export function FloatingActionButton() {
  const navigate = useNavigate()

  return (
    <motion.button
      type="button"
      onClick={() => navigate('/spin')}
      aria-label="Spin the wheel"
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.94 }}
      className="fixed bottom-20 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-purple-pink text-white shadow-glow-purple animate-pulse-glow lg:bottom-8"
    >
      <Disc3 className="h-6 w-6" />
    </motion.button>
  )
}
