'use client'
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function CartPage() {
  const [data, setData] = useState<any>(null);
  const [cart, setCart] = useState<Record<string, number>>({});

  useEffect(() => {
    axios.get(`${API}/products`).then(r => setData(r.data));
    const c = JSON.parse(localStorage.getItem('df_cart') || '{}');
    setCart(c);
  }, []);

  if (!data) return <div>Загрузка…</div>;

  const items = Object.entries(cart).map(([id, qty]) => {
    const p = data.products.find((x: any) => x.id === id);
    return { p, qty };
  }).filter(x => x.p);

  const total = items.reduce((s: number, it: any) => s + it.p.price * it.qty, 0);

  function change(id: string, delta: number) {
    const next = { ...cart, [id]: Math.max(0, (cart[id] || 0) + delta) };
    if (next[id] === 0) delete next[id];
    setCart(next);
    localStorage.setItem('df_cart', JSON.stringify(next));
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Корзина</h2>
      <div className="space-y-4">
        {items.length === 0 && <div>Пусто</div>}
        {items.map(({p, qty}: any) => (
          <div key={p.id} className="card flex items-center gap-4">
            {p.imageUrl && <img src={p.imageUrl} alt="" className="w-20 h-20 object-cover" />}
            <div className="flex-1">
              <div className="font-medium">{p.title}</div>
              <div className="text-white/70">{(p.price/100).toFixed(2)} ₽</div>
            </div>
            <div className="flex items-center gap-2">
              <button className="btn" onClick={() => change(p.id,-1)}>-</button>
              <div>{qty}</div>
              <button className="btn" onClick={() => change(p.id,1)}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="text-right text-lg">Итого: {(total/100).toFixed(2)} ₽</div>
      <a className="btn" href="/checkout">Оформить заказ</a>
    </div>
  );
}
