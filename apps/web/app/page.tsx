'use client'
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

declare global {
  interface Window { Telegram: any }
}

export default function Home() {
  const [data, setData] = useState<any>(null);
  const [cart, setCart] = useState<Record<string, number>>({});

  useEffect(() => {
    axios.get(`${API}/products`).then(r => setData(r.data));
    try {
      const tg = window.Telegram?.WebApp;
      tg?.ready();
      tg?.expand();
      tg?.MainButton?.setText('Открыть корзину');
      tg?.MainButton?.onClick(() => {
        window.location.href = '/cart';
      });
      tg?.MainButton?.show();
    } catch {}
  }, []);

  function addToCart(id: string) {
    const next = { ...cart, [id]: (cart[id] || 0) + 1 };
    setCart(next);
    localStorage.setItem('df_cart', JSON.stringify(next));
  }

  if (!data) return <div>Загрузка…</div>;

  return (
    <div className="space-y-6">
      {data.storefront?.data?.bannerUrl && (
        <img src={data.storefront.data.bannerUrl} alt="banner" className="w-full h-48 object-cover" />
      )}
      <div className="grid-products">
        {data.products.map((p: any) => (
          <div key={p.id} className="card space-y-2">
            {p.imageUrl && <img src={p.imageUrl} alt={p.title} className="w-full h-40 object-cover" />}
            <div className="font-medium">{p.title}</div>
            <div className="text-white/70">{(p.price/100).toFixed(2)} ₽</div>
            <button className="btn" onClick={() => addToCart(p.id)}>В корзину</button>
          </div>
        ))}
      </div>
    </div>
  );
}
