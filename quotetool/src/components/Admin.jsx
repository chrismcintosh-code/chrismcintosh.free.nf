import { useEffect, useState } from 'react';
import { adminLogin, adminLogout, adminMe } from '../api.js';

export default function Admin() {
  const [me, setMe] = useState(undefined);
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState(null);

  useEffect(() => { adminMe().then(setMe); }, []);

  if (me === undefined) return <div style={{padding:40}}>Loading…</div>;

  if (!me) {
    return (
      <div className="card" style={{maxWidth:360,margin:'80px auto'}}>
        <h2 style={{marginTop:0}}>Admin login</h2>
        {err && <div style={{color:'var(--danger)',marginBottom:8}}>{err}</div>}
        <form onSubmit={async (e) => {
          e.preventDefault(); setErr(null);
          try { setMe(await adminLogin(u, p)); } catch (e) { setErr(e.message); }
        }}>
          <input placeholder="username" value={u} onChange={e=>setU(e.target.value)}
                 style={inputStyle} />
          <input type="password" placeholder="password" value={p} onChange={e=>setP(e.target.value)}
                 style={inputStyle} />
          <button className="primary" type="submit" style={{width:'100%'}}>Sign in</button>
        </form>
      </div>
    );
  }

  return (
    <main style={{maxWidth:900,margin:'40px auto',padding:'0 20px'}}>
      <div className="flex" style={{justifyContent:'space-between',alignItems:'center'}}>
        <h1>Price editor</h1>
        <button className="ghost" onClick={async () => { await adminLogout(); setMe(null); }}>
          Sign out ({me.username})
        </button>
      </div>
      <p className="muted">Item/bundle editor UI goes here — PATCH /api/admin/items.php and /api/admin/bundles.php
        are already wired.</p>
    </main>
  );
}

const inputStyle = {
  width:'100%',padding:'10px 12px',margin:'6px 0 12px',
  background:'#0f172a',border:'1px solid #23314d',
  borderRadius:10,color:'#e8eefc',font:'inherit',
};
