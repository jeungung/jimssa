import { useState } from 'react'
import { supabase } from '../lib/supabase.ts'

export function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password: pw })
    if (error) setErr(error.message === 'Invalid login credentials' ? '이메일 또는 비밀번호가 맞지 않아요' : error.message)
    setBusy(false)
  }

  return (
    <form className="center-screen" onSubmit={submit}>
      <div style={{ textAlign: 'center', marginBottom: 12 }}>
        <img src="/icon.svg" width={72} height={72} alt="" style={{ margin: '0 auto 10px' }} />
        <h1 style={{ margin: 0 }}>짐싸</h1>
        <p className="muted">부부 공용 출국 준비 체크리스트</p>
      </div>
      <input className="input" type="email" autoComplete="username" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input className="input" type="password" autoComplete="current-password" placeholder="비밀번호" value={pw} onChange={(e) => setPw(e.target.value)} required />
      {err && <div className="over small">{err}</div>}
      <button className="btn primary block" disabled={busy}>
        로그인
      </button>
      <p className="tiny dim" style={{ textAlign: 'center' }}>
        계정은 Supabase 대시보드 → Authentication → Users 에서 두 분 것을 만들어 주세요.
      </p>
    </form>
  )
}
