'use client'
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

declare global { interface Window { Telegram: any } }

export default function Account() {
  const [orders, setOrders] = useState<any[]>([]);
  useEffect(() => {
    const initData = window.Telegram?.WebApp?.initData || '';
    const url = new URL(window.location.href);
    const orderId = url.searchParams.get('order');
    axios.get(`${API}/orders/me`, { params: { initData } }).then(r => {
      setOrders(r.data.orders);
    });
  }, []);
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Мои заказы</h2>
      {orders.length === 0 && <div>Заказов пока нет.</div>}
      {orders.map((o: any) => (
        <div key={o.id} className="card">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Заказ {o.id}</div>
              <div className="text-sm text-white/70">Статус: {o.status}</div>
            </div>
            <div className="text-lg">{(o.totalAmount/100).toFixed(2)} ₽</div>
          </div>
          <div className="mt-2 text-sm text-white/70">
            {o.items.map((it: any) => (
              <div key={it.id}>{it.product.title} × {it.quantity}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
