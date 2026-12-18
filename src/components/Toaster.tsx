import { useEffect, useState } from 'react'

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let t: number | undefined
    const h = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail)
      window.clearTimeout(t)
      t = window.setTimeout(() => setMsg(null), 2200)
    }
    window.addEventListener('jimssa:toast', h)
    return () => window.removeEventListener('jimssa:toast', h)
  }, [])
  return msg ? <div className="toast">{msg}</div> : null
}
