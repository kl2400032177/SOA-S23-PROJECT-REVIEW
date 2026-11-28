import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, ChevronRight, CircleUserRound, LogOut, Menu, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { api, ApiError } from './api';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(v || 0));
const dateFmt = (v) => v ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${v}T00:00:00`)) : '—';
const today = () => new Date().toISOString().slice(0, 10);
const tokenFrom = (data) => data?.token || data?.jwt || data?.accessToken || data?.data?.token || (typeof data === 'string' ? data : null);
const userFrom = (data) => data?.user || data?.data?.user || null;

function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('starlight-session') || 'null'));
  const saveSession = (next) => { setSession(next); next ? localStorage.setItem('starlight-session', JSON.stringify(next)) : localStorage.removeItem('starlight-session'); };
  return <><Navbar session={session} logout={() => saveSession(null)} /><main><Routes>
    <Route path="/" element={<Home session={session} />} />
    <Route path="/rooms" element={<Protected session={session}><Rooms session={session} /></Protected>} />
    <Route path="/login" element={session ? <Navigate to="/rooms" replace /> : <Auth mode="login" saveSession={saveSession} />} />
    <Route path="/register" element={session ? <Navigate to="/rooms" replace /> : <Auth mode="register" saveSession={saveSession} />} />
    <Route path="/bookings" element={<Protected session={session}><Bookings session={session} /></Protected>} />
    <Route path="/bookings/:id" element={<Protected session={session}><BookingDetail session={session} /></Protected>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></main><footer>© {new Date().getFullYear()} Starlight Stays & Resorts <span>•</span> Crafted for effortless stays</footer></>;
}

function Navbar({ session, logout }) { const [open, setOpen] = useState(false); const navigate = useNavigate(); const end = () => { logout(); setOpen(false); navigate('/'); }; return <header><Link className="brand" to="/"><span className="brand-mark">S</span><span>STARLIGHT <i>STAYS</i></span></Link><button className="menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button><nav className={open ? 'open' : ''}><NavLink to="/">Home</NavLink><NavLink to="/rooms">Rooms</NavLink>{session ? <><NavLink to="/bookings">My bookings</NavLink><button className="profile" onClick={end}><CircleUserRound size={17} /> {session.user?.name || session.user?.email || 'Account'} <LogOut size={16} /></button></> : <><NavLink to="/login">Sign in</NavLink><Link className="nav-cta" to="/register">Create account</Link></>}</nav></header>; }
function Protected({ session, children }) { return session ? children : <Navigate to="/login" replace />; }

function Home({ session }) { return <><section className="hero"><div className="hero-copy"><p className="eyebrow">A BETTER WAY TO STAY</p><h1>Where every stay<br /><em>feels like starlight.</em></h1><p className="lead">Thoughtful rooms, effortless reservations, and stays you will remember long after checkout.</p><div className="actions"><Link className="button primary" to="/rooms">Explore rooms <ChevronRight size={18} /></Link>{!session && <Link className="button ghost" to="/register">Plan your escape</Link>}</div><div className="trust"><span><ShieldCheck /> Secure reservations</span><span><Sparkles /> Curated comfort</span></div></div><div className="hero-card"><div><p>FEATURED STAY</p><h3>THE COASTAL<br />SUITE</h3><span>from ₹6,500 / night</span></div><div className="arch"></div></div></section><section className="value-section"><p className="eyebrow">THE STARLIGHT DIFFERENCE</p><h2>Stay beautifully.<br />Book simply.</h2><div className="value-grid"><Value n="01" title="Find your room" text="Browse available rooms and choose a space that suits your journey." /><Value n="02" title="Reserve in moments" text="Select your dates, guests and confirm through a secure booking flow." /><Value n="03" title="Stay in control" text="See every reservation in one place and cancel when plans change." /></div></section></> }
function Value({ n, title, text }) { return <article className="value"><b>{n}</b><h3>{title}</h3><p>{text}</p></article>; }

function Auth({ mode, saveSession }) { const nav = useNavigate(); const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' }); const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const isLogin = mode === 'login'; const submit = async (e) => { e.preventDefault(); setError(''); if (!isLogin && form.password !== form.confirmPassword) return setError('Passwords do not match.'); if (form.password.length < 6) return setError('Password must have at least 6 characters.'); setLoading(true); try { const payload = isLogin ? { email: form.email, password: form.password } : { name: form.name, email: form.email, password: form.password }; const data = isLogin ? await api.login(payload) : await api.register(payload); if (isLogin) { const token = tokenFrom(data); if (!token) throw new Error('Login succeeded but no JWT was found in the response. Check the response property name in src/api.js.'); saveSession({ token, user: userFrom(data) || { name: form.name, email: data?.email || form.email, role: data?.role } }); nav('/rooms'); } else { const token = tokenFrom(data); if (token) { saveSession({ token, user: userFrom(data) || { name: form.name, email: data?.email || form.email, role: data?.role } }); nav('/rooms'); } else { nav('/login', { state: { registered: true } }); } } } catch (err) { setError(err.message || 'Unable to continue. Please try again.'); } finally { setLoading(false); } }; return <section className="auth-shell"><div className="auth-aside"><p className="eyebrow">STARLIGHT STAYS</p><h1>{isLogin ? 'Welcome back to your next escape.' : 'Your next beautiful stay starts here.'}</h1><p>One secure account for reservations, details and changes—all through Starlight.</p></div><form className="auth-card" onSubmit={submit}><p className="eyebrow">{isLogin ? 'WELCOME BACK' : 'CREATE ACCOUNT'}</p><h2>{isLogin ? 'Sign in' : 'Join Starlight'}</h2>{error && <Alert text={error} />}{!isLogin && <Field label="Full name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />}<Field label="Email address" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required /><Field label="Password" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} required />{!isLogin && <Field label="Confirm password" type="password" value={form.confirmPassword} onChange={(v) => setForm({ ...form, confirmPassword: v })} required />}<button className="button primary full" disabled={loading}>{loading ? 'Please wait…' : isLogin ? 'Sign in to Starlight' : 'Create account'} <ChevronRight size={18} /></button><p className="switch">{isLogin ? 'New to Starlight?' : 'Already have an account?'} <Link to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Sign in'}</Link></p></form></section>; }
function Field({ label, type = 'text', value, onChange, required, min, max }) { return <label className="field"><span>{label}</span><input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} min={min} max={max} /></label>; }
function Alert({ text, action }) { return <div className="alert">{text}{action}</div>; }

function Rooms({ session }) { const [rooms, setRooms] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [query, setQuery] = useState(''); const [type, setType] = useState(''); const [selected, setSelected] = useState(null); const load = () => { setLoading(true); setError(''); api.rooms(session.token).then((r) => setRooms(Array.isArray(r) ? r : r?.content || r?.data || [])).catch((e) => setError(e.message)).finally(() => setLoading(false)); }; useEffect(load, []); const types = [...new Set(rooms.map((r) => r.roomType || r.type).filter(Boolean))]; const filtered = rooms.filter((r) => `${r.roomNumber || ''} ${r.roomType || r.type || ''}`.toLowerCase().includes(query.toLowerCase()) && (!type || (r.roomType || r.type) === type)); return <section className="page"><div className="page-heading"><div><p className="eyebrow">DISCOVER YOUR STAY</p><h1>Rooms with a<br /><em>point of view.</em></h1></div><p>Every room is designed as a quiet, considered escape.</p></div><div className="filters"><label><Search size={18} /><input placeholder="Search rooms" value={query} onChange={(e) => setQuery(e.target.value)} /></label><select value={type} onChange={(e) => setType(e.target.value)}><option value="">All room types</option>{types.map((t) => <option key={t}>{t}</option>)}</select></div>{error && <Alert text={error} action={<button className="text-button" onClick={load}>Try again</button>} />}{loading ? <Loader /> : filtered.length ? <div className="room-grid">{filtered.map((room) => <RoomCard key={room.id || room.roomId} room={room} onBook={() => setSelected(room)} />)}</div> : <Empty title="No rooms found" text="Try changing your search or filter." />}{selected && <BookingModal room={selected} session={session} close={() => setSelected(null)} />}</section>; }
const roomPhotos = {
  single: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1000&q=85',
  double: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=85',
  suite: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1000&q=85',
  deluxe: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=85',
  default: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1000&q=85'
};
function roomPhoto(type) { const name = String(type || '').toLowerCase(); return roomPhotos[Object.keys(roomPhotos).find((key) => name.includes(key))] || roomPhotos.default; }
function RoomCard({ room, onBook }) { const price = room.pricePerNight ?? room.price ?? room.rate; const type = room.roomType || room.type || 'Signature Room'; return <article className="room-card"><div className="room-image" style={{ backgroundImage: `linear-gradient(20deg, rgba(17,41,35,.64), rgba(17,41,35,.06) 65%), url(${roomPhoto(type)})`, backgroundPosition: 'center', backgroundSize: 'cover' }}><span>{type.toUpperCase()}</span></div><div className="room-info"><div><p className="eyebrow">ROOM {room.roomNumber || room.id}</p><h3>{type}</h3><p className="muted">Up to {room.capacity || room.maxGuests || 2} guests · Available now</p></div><div className="price"><b>{money(price)}</b><span>per night</span></div></div><button className="text-button" onClick={onBook}>Reserve this room <ChevronRight size={17} /></button></article>; }

function BookingModal({ room, session, close }) { const nav = useNavigate(); const [form, setForm] = useState({ checkInDate: today(), checkOutDate: '', guests: '1' }); const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const price = Number(room.pricePerNight ?? room.price ?? room.rate ?? 0); const nights = form.checkOutDate && form.checkOutDate > form.checkInDate ? Math.round((new Date(form.checkOutDate) - new Date(form.checkInDate)) / 86400000) : 0; const total = price * nights; const submit = async (e) => { e.preventDefault(); if (!session) return nav('/login'); if (!nights) return setError('Choose a checkout date after check-in.'); if (Number(form.guests) > Number(room.capacity || room.maxGuests || 99)) return setError(`This room accommodates up to ${room.capacity || room.maxGuests} guests.`); setLoading(true); setError(''); try { await api.createBooking({ roomId: room.id, guestEmail: session.user.email, checkIn: form.checkInDate, checkOut: form.checkOutDate }, session.token); close(); nav('/bookings'); } catch (e) { setError(e.message); } finally { setLoading(false); } }; return <div className="modal-backdrop" onMouseDown={close}><div className="modal" onMouseDown={(e) => e.stopPropagation()}><button className="close" onClick={close}><X /></button><p className="eyebrow">RESERVE YOUR STAY</p><h2>{room.roomType || room.type || 'Selected room'}</h2><p className="muted">{money(price)} per night · up to {room.capacity || room.maxGuests || 2} guests</p>{error && <Alert text={error} />}<form onSubmit={submit} className="booking-form"><Field label="Check-in" type="date" value={form.checkInDate} onChange={(v) => setForm({ ...form, checkInDate: v })} min={today()} required /><Field label="Check-out" type="date" value={form.checkOutDate} onChange={(v) => setForm({ ...form, checkOutDate: v })} min={form.checkInDate} required /><Field label="Guests" type="number" value={form.guests} onChange={(v) => setForm({ ...form, guests: v })} min="1" max={room.capacity || room.maxGuests || 99} required /><div className="total"><span>{nights || 0} night{nights === 1 ? '' : 's'}</span><b>{money(total)}</b></div><button className="button primary full" disabled={loading}>{session ? loading ? 'Confirming…' : 'Confirm reservation' : 'Sign in to reserve'} <ChevronRight size={18} /></button></form></div></div>; }

const nightsOf = (b) => Math.round((new Date(b.checkOut) - new Date(b.checkIn)) / 86400000);

function Bookings({ session }) {
  const [items, setItems] = useState([]);
  const [rooms, setRooms] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api.bookings(session.token), api.rooms(session.token)])
      .then(([b, r]) => {
        setItems([...(Array.isArray(b) ? b : [])].sort((x, y) => y.id - x.id));
        setRooms(Object.fromEntries((Array.isArray(r) ? r : []).map((room) => [room.id, room])));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [session.token]);
  return (
    <section className="page">
      <div className="page-heading compact">
        <div><p className="eyebrow">YOUR RESERVATIONS</p><h1>My <em>bookings.</em></h1></div>
        <Link className="button ghost" to="/rooms">Explore rooms</Link>
      </div>
      {error && <Alert text={error} />}
      {loading ? <Loader /> : items.length
        ? <div className="booking-list">{items.map((b) => <BookingCard key={b.id} booking={b} room={rooms[b.roomId]} />)}</div>
        : <Empty title="No stays planned yet" text="Your next extraordinary stay is waiting." action="Explore available rooms" />}
    </section>
  );
}

function BookingCard({ booking, room }) {
  const status = booking.status || 'CONFIRMED';
  const nights = nightsOf(booking);
  return (
    <Link className="booking-card" to={`/bookings/${booking.id}`}>
      <div className="booking-icon"><CalendarDays /></div>
      <div className="booking-main">
        <p className="eyebrow">BOOKING #{booking.id}{room ? ` · ${room.propertyName}` : ''}</p>
        <h3>{room?.roomType || `Room ${booking.roomId}`}</h3>
        <p>{dateFmt(booking.checkIn)} — {dateFmt(booking.checkOut)} <span>·</span> {nights} night{nights === 1 ? '' : 's'}</p>
      </div>
      <div className="booking-side">
        <span className={`status ${status.toLowerCase()}`}>{status}</span>
        {room && <b>{money(room.pricePerNight * nights)}</b>}
        <ChevronRight />
      </div>
    </Link>
  );
}

function BookingDetail({ session }) {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const load = () => {
    setLoading(true);
    api.booking(id, session.token)
      .then(async (b) => {
        setBooking(b);
        try { setRoom(await api.room(b.roomId, session.token)); } catch { /* room details are optional */ }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [id]);
  const cancel = async () => {
    if (!confirm('Cancel this reservation? This action cannot be undone.')) return;
    setCancelling(true);
    try { await api.cancelBooking(id, session.token); load(); }
    catch (e) { setError(e.message); }
    finally { setCancelling(false); }
  };
  if (loading) return <section className="page"><Loader /></section>;
  if (error || !booking) return <section className="page"><Alert text={error || 'Booking not found.'} /><Link className="button ghost" to="/bookings">Back to bookings</Link></section>;
  const status = booking.status || 'CONFIRMED';
  const nights = nightsOf(booking);
  return (
    <section className="page detail">
      <Link className="back" to="/bookings">← My bookings</Link>
      <div className="detail-card">
        <div className="detail-title">
          <div><p className="eyebrow">BOOKING #{id}</p><h1>{room?.roomType || `Room ${booking.roomId}`}</h1></div>
          <span className={`status ${status.toLowerCase()}`}>{status}</span>
        </div>
        <div className="detail-grid">
          <Info label="PROPERTY" value={room?.propertyName || '—'} />
          <Info label="CHECK-IN" value={dateFmt(booking.checkIn)} />
          <Info label="CHECK-OUT" value={dateFmt(booking.checkOut)} />
          <Info label="NIGHTS" value={nights} />
          <Info label="TOTAL" value={room ? money(room.pricePerNight * nights) : '—'} />
        </div>
        {status.toUpperCase() !== 'CANCELLED' && (
          <button className="button danger" disabled={cancelling} onClick={cancel}>{cancelling ? 'Cancelling…' : 'Cancel reservation'}</button>
        )}
      </div>
    </section>
  );
}
function Info({ label, value }) { return <div className="info"><span>{label}</span><b>{value}</b></div>; }
function Loader() { return <div className="loader"><i></i><span>Finding exceptional stays…</span></div>; }
function Empty({ title, text, action }) { return <div className="empty"><Sparkles size={29} /><h2>{title}</h2><p>{text}</p>{action && <Link className="button primary" to="/rooms">{action} <ChevronRight size={18} /></Link>}</div>; }
export default App;