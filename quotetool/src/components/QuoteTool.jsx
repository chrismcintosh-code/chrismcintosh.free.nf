import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getCatalog, priceQuote, sendCustomRequest } from '../api.js';

const fmt = (n) =>
  (n ?? 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

export default function QuoteTool() {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(null);

  const [step, setStep] = useState('site');       // site | category | build
  const [siteType, setSiteType] = useState(null); // 'new' | 'existing'
  const [categoryId, setCategoryId] = useState(null);
  const [lines, setLines] = useState([]);         // [{ item_id, qty }]
  const [rushId, setRushId] = useState(null);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState(null);
  const [showCustom, setShowCustom] = useState(false);

  useEffect(() => {
    getCatalog().then(setCatalog).catch((e) => setError(e.message));
  }, []);

  // Live repricing whenever the cart changes
  useEffect(() => {
    if (!catalog) return;
    if (lines.length === 0) {
      setQuote(null);
      return;
    }
    priceQuote({ lines, rush_option_id: rushId })
      .then((q) => { setQuote(q); setQuoteError(null); })
      .catch((e) => setQuoteError(e.message));
  }, [lines, rushId, catalog]);

  if (error) return <div className="card" style={{ margin: 40 }}>Error: {error}</div>;
  if (!catalog) return <div className="card" style={{ margin: 40 }}>Loading catalog…</div>;

  const itemsById = Object.fromEntries(catalog.items.map((i) => [i.id, i]));
  const categoryById = Object.fromEntries(catalog.categories.map((c) => [c.id, c]));

  const itemsInCategory = (cid) =>
    catalog.items.filter(
      (i) =>
        i.category_id === cid &&
        (i.site_scope === 'both' || i.site_scope === siteType)
    );

  const qtyOf = (id) => lines.find((l) => l.item_id === id)?.qty ?? 0;

  const setQty = (id, qty) => {
    setLines((prev) => {
      const others = prev.filter((l) => l.item_id !== id);
      if (qty <= 0) return others;
      return [...others, { item_id: id, qty }];
    });
  };

  const totalQty = lines.reduce((s, l) => s + l.qty, 0);

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ maxWidth: 1180, margin: '40px auto', padding: '0 20px' }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 40, margin: '0 0 6px' }}>Build your quote</h1>
        <p className="muted" style={{ margin: 0 }}>
          Pick what you need. Everything adds up live.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24 }}>
        <section>
          <AnimatePresence mode="wait">
            {step === 'site' && (
              <motion.div
                key="site"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}
              >
                <SiteChoice
                  title="New website"
                  desc="Design, brand, and build a fresh site."
                  onClick={() => {
                    setSiteType('new');
                    setStep('category');
                  }}
                />
                <SiteChoice
                  title="Existing website"
                  desc="Add pages, features, or fixes to your current site."
                  onClick={() => {
                    setSiteType('existing');
                    setStep('category');
                  }}
                />
              </motion.div>
            )}

            {step === 'category' && (
              <motion.div
                key="category"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
              >
                <div className="flex" style={{ alignItems: 'center', marginBottom: 16 }}>
                  <button className="ghost" onClick={() => setStep('site')}>
                    ← Back
                  </button>
                  <div className="muted">
                    Quoting for a <b>{siteType}</b> site
                  </div>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: 14,
                  }}
                >
                  {catalog.categories
                    .filter((c) => itemsInCategory(c.id).length > 0)
                    .map((c) => (
                      <CategoryCard
                        key={c.id}
                        title={c.name}
                        count={itemsInCategory(c.id).length}
                        onClick={() => {
                          setCategoryId(c.id);
                          setStep('build');
                        }}
                      />
                    ))}
                </div>
              </motion.div>
            )}

            {step === 'build' && (
              <motion.div
                key="build"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <div className="flex" style={{ alignItems: 'center', marginBottom: 16 }}>
                  <button className="ghost" onClick={() => setStep('category')}>
                    ← Categories
                  </button>
                  <h2 style={{ margin: 0 }}>{categoryById[categoryId]?.name}</h2>
                </div>

                <div style={{ display: 'grid', gap: 12 }}>
                  {itemsInCategory(categoryId).map((it) => (
                    <ItemRow
                      key={it.id}
                      item={it}
                      qty={qtyOf(it.id)}
                      onQty={(n) => setQty(it.id, n)}
                    />
                  ))}
                  {itemsInCategory(categoryId).length === 0 && (
                    <div className="muted">No items in this category for a {siteType} site.</div>
                  )}
                </div>

                <div style={{ marginTop: 24 }}>
                  <button className="ghost" onClick={() => setShowCustom(true)}>
                    + Custom feature (free quote)
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <aside
          style={{
            position: 'sticky',
            top: 20,
            alignSelf: 'start',
            display: 'grid',
            gap: 12,
          }}
        >
          <div className="card">
            <h3 style={{ margin: '0 0 12px' }}>Your quote</h3>
            {lines.length === 0 && (
              <div className="muted" style={{ fontSize: 14 }}>
                Nothing selected yet.
              </div>
            )}

            {lines.length > 0 && (
              <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                {lines.map((l) => {
                  const it = itemsById[l.item_id];
                  if (!it) return null;
                  return (
                    <div key={l.item_id} className="flex" style={{ justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 14 }}>
                        {it.name} <span className="muted">× {l.qty}</span>
                      </span>
                      <span style={{ fontSize: 14 }}>{fmt(it.price * l.qty)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {quoteError && (
              <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 8 }}>
                {quoteError}
              </div>
            )}

            <label style={{ display: 'block', fontSize: 13, marginTop: 8 }} className="muted">
              Rush delivery
            </label>
            <select
              value={rushId ?? ''}
              onChange={(e) => setRushId(e.target.value === '' ? null : Number(e.target.value))}
              style={{
                width: '100%',
                padding: '8px 10px',
                marginTop: 4,
                background: '#0f172a',
                color: '#e8eefc',
                border: '1px solid #23314d',
                borderRadius: 8,
              }}
            >
              <option value="">None</option>
              {catalog.rush_options.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} (+{r.surcharge_percent}%)
                </option>
              ))}
            </select>

            {quote && (
              <div style={{ marginTop: 16, borderTop: '1px solid #1f2c45', paddingTop: 12 }}>
                <Row label="Subtotal" value={fmt(quote.one_time_subtotal)} />
                {quote.rush_surcharge > 0 && (
                  <Row label={`Rush (${quote.rush})`} value={fmt(quote.rush_surcharge)} />
                )}
                <Row label="One-time total" value={fmt(quote.one_time_total)} bold />
                {quote.monthly_total > 0 && (
                  <Row label="Monthly" value={`${fmt(quote.monthly_total)} / mo`} />
                )}
                {quote.needs_database && (
                  <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                    Database setup included.
                  </div>
                )}
              </div>
            )}
          </div>

          <button className="primary" disabled={lines.length === 0}>
            Request this quote
          </button>
        </aside>
      </div>

      {showCustom && (
        <CustomRequestModal
          onClose={() => setShowCustom(false)}
          onSubmit={async (payload) => {
            await sendCustomRequest(payload);
            setShowCustom(false);
          }}
        />
      )}
    </motion.main>
  );
}

function Row({ label, value, bold }) {
  return (
    <div
      className="flex"
      style={{
        justifyContent: 'space-between',
        fontWeight: bold ? 700 : 400,
        margin: '4px 0',
      }}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function SiteChoice({ title, desc, onClick }) {
  return (
    <motion.button
      whileHover={{ y: -3, borderColor: '#5eead4' }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="card"
      style={{ textAlign: 'left', cursor: 'pointer', border: '1px solid #1f2c45' }}
    >
      <div style={{ fontSize: 20, fontWeight: 600 }}>{title}</div>
      <div className="muted" style={{ marginTop: 8, fontSize: 14 }}>{desc}</div>
    </motion.button>
  );
}

function CategoryCard({ title, count, onClick }) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="card"
      style={{ textAlign: 'left', cursor: 'pointer' }}
    >
      <div style={{ fontWeight: 600 }}>{title}</div>
      <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
        {count} {count === 1 ? 'option' : 'options'}
      </div>
    </motion.button>
  );
}

function ItemRow({ item, qty, onQty }) {
  return (
    <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600 }}>{item.name}</div>
        {item.description && (
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
            {item.description}
          </div>
        )}
        <div style={{ color: 'var(--accent)', fontWeight: 700, marginTop: 6 }}>
          {fmt(item.price)} <span className="muted" style={{ fontWeight: 400 }}>/ {item.unit}</span>
        </div>
      </div>
      <div className="flex" style={{ alignItems: 'center', gap: 6 }}>
        <button className="ghost" onClick={() => onQty(Math.max(0, qty - 1))}>−</button>
        <div style={{ width: 28, textAlign: 'center' }}>{qty}</div>
        <button className="ghost" onClick={() => onQty(qty + 1)}>+</button>
      </div>
    </div>
  );
}

function CustomRequestModal({ onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const valid = name && email && description;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(3,7,18,0.7)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        zIndex: 50,
      }}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="card"
        style={{ width: 'min(520px, 100%)' }}
      >
        <h3 style={{ marginTop: 0 }}>Request a custom feature</h3>
        <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
          Describe what you need. We’ll get back within 2 business days.
        </p>
        {err && <div style={{ color: 'var(--danger)', marginBottom: 8 }}>{err}</div>}
        <input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} style={input} />
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={input} />
        <input placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} style={input} />
        <textarea
          placeholder="Describe your feature"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          style={input}
        />
        <div className="flex" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <button className="ghost" onClick={onClose}>Cancel</button>
          <button
            className="primary"
            disabled={!valid || busy}
            onClick={async () => {
              setBusy(true);
              setErr(null);
              try {
                await onSubmit({ name, email, phone, description });
              } catch (e) {
                setErr(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Sending…' : 'Send request'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

const input = {
  width: '100%',
  padding: '10px 12px',
  margin: '6px 0',
  background: '#0f172a',
  border: '1px solid #23314d',
  borderRadius: 10,
  color: '#e8eefc',
  font: 'inherit',
};