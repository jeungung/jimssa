import { useStore } from '../lib/store.tsx'

export function WhoAmI() {
  const { settings, setMe } = useStore()
  return (
    <div className="center-screen">
      <h1 style={{ textAlign: 'center', margin: 0 }}>누구세요? 🙂</h1>
      <p className="muted" style={{ textAlign: 'center' }}>
        이 휴대폰을 쓰는 사람을 골라 주세요. 수정 기록에 표시돼요.
      </p>
      <button className="btn block" style={{ minHeight: 64, fontSize: 20 }} onClick={() => setMe('husband')}>
        {settings.names.husband}
      </button>
      <button className="btn block" style={{ minHeight: 64, fontSize: 20 }} onClick={() => setMe('wife')}>
        {settings.names.wife}
      </button>
    </div>
  )
}
