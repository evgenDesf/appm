'use client'
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function Admin() {
  const [token, setToken] = useState<string>('');
  const [authed, setAuthed] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [broadcast, setBroadcast] = useState('');

  function saveToken() {
    localStorage.setItem('df_admin_token', token);
    setAuthed(true);
  }
  function loadToken() {
    const t = localStorage.getItem('df_admin_token');
    if (t) { setToken(t); setAuthed(true); }
  }
  useEffect(loadToken, []);

  function headers() { return { 'x-admin-token': token }; }
  async function refresh() {
    const [p, o, c] = await Promise.all([
      axios.get(`${API}/admin/products`, { headers: headers() }),
      axios.get(`${API}/admin/orders`, { headers: headers() }),
      axios.get(`${API}/admin/channels`, { headers: headers() })
    ]);
    setProducts(p.data.products);
    setOrders(o.data.orders);
    setChannels(c.data.channels);
  }
  useEffect(() => { if (authed) refresh(); }, [authed]);

  async function addChannel() {
    const chatId = prompt('Введите chatId канала (бот должен быть админом):');
    if (!chatId) return;
    await axios.post(`${API}/admin/channels`, { chatId }, { headers: headers() });
    refresh();
  }
  async function sendBroadcast() {
    await axios.post(`${API}/admin/broadcast`, { text: broadcast }, { headers: headers() });
    alert('Отправлено');
  }

  if (!authed) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Админ-панель</h2>
        <input className="input" placeholder="ADMIN_TOKEN" value={token} onChange={e=>setToken(e.target.value)} />
        <button className="btn" onClick={saveToken}>Войти</button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Товары</h2>
        <button className="btn" onClick={refresh}>Обновить</button>
      </div>
      <div className="grid-products">
        {products.map((p: any) => (
          <div key={p.id} className="card">
            {p.imageUrl && <img src={p.imageUrl} className="w-full h-40 object-cover" />}
            <div className="font-medium">{p.title}</div>
            <div className="text-sm">{(p.price/100).toFixed(2)} ₽</div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Каналы</h3>
        <div className="flex gap-2">
          <button className="btn" onClick={addChannel}>Добавить канал</button>
          <input className="input flex-1" placeholder="Текст рассылки…" value={broadcast} onChange={e=>setBroadcast(e.target.value)} />
          <button className="btn" onClick={sendBroadcast}>Разослать</button>
        </div>
        <ul className="text-sm text-white/70 list-disc pl-6">
          {channels.map((c:any)=> <li key={c.id}>{c.chatId} {c.title?`— ${c.title}`:''}</li>)}
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Заказы</h3>
        <div className="space-y-3">
          {orders.map((o:any)=> (
            <div key={o.id} className="card">
              <div className="flex items-center justify-between">
                <div className="font-medium">Заказ {o.id}</div>
                <div>{(o.totalAmount/100).toFixed(2)} ₽</div>
              </div>
              <div className="text-sm text-white/70">Статус: {o.status}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
