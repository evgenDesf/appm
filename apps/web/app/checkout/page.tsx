'use client'
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

declare global { interface Window { Telegram: any } }

export default function Checkout() {
  const [isLegal, setIsLegal] = useState(false);
  const [provider, setProvider] = useState<'YOOKASSA'|'SBER'|'TINKOFF'>('YOOKASSA');
  const [form, setForm] = useState<any>({});
  const [busy, setBusy] = useState(false);

  function onChange(e: any) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit() {
    setBusy(true);
    const cart = JSON.parse(localStorage.getItem('df_cart') || '{}');
    const items = Object.entries(cart).map(([productId, quantity]: any) => ({ productId, quantity }));
    const initData = window.Telegram?.WebApp?.initData || '';
    const payload: any = {
      initData, isLegalEntity: isLegal, paymentProvider: provider, items
    };
    if (isLegal) {
      payload.legal = {
        companyName: form.companyName || '',
        inn: form.inn || '',
        kpp: form.kpp || '',
        legalAddr: form.legalAddr || ''
      };
    } else {
      payload.individual = {
        recipientName: form.recipientName || '',
        phone: form.phone || ''
      };
    }
    const r = await axios.post(`${API}/orders`, payload);
    const url = r.data.paymentUrl;
    if (url) {
      try {
        window.Telegram?.WebApp?.openLink(url, { try_instant_view: false });
      } catch {
        window.open(url, '_blank');
      }
    }
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Оформление</h2>

      <div className="card">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={isLegal} onChange={e=>setIsLegal(e.target.checked)} />
          Оплата от юридического лица
        </label>
      </div>

      {isLegal ? (
        <div className="grid gap-4 md:grid-cols-2">
          <input className="input" placeholder="Наименование компании" name="companyName" onChange={onChange} />
          <input className="input" placeholder="ИНН" name="inn" onChange={onChange} />
          <input className="input" placeholder="КПП" name="kpp" onChange={onChange} />
          <input className="input" placeholder="Юридический адрес" name="legalAddr" onChange={onChange} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <input className="input" placeholder="Получатель (ФИО)" name="recipientName" onChange={onChange} />
          <input className="input" placeholder="Телефон" name="phone" onChange={onChange} />
        </div>
      )}

      <div className="card">
        <div className="font-medium mb-2">Способ оплаты</div>
        <div className="flex gap-2 flex-wrap">
          {(['YOOKASSA','SBER','TINKOFF'] as const).map(p => (
            <button key={p} className={`btn ${provider===p?'bg-white/10':''}`} onClick={()=>setProvider(p)}>{p}</button>
          ))}
        </div>
      </div>

      <button disabled={busy} className="btn" onClick={submit}>{busy?'Обработка…':'Перейти к оплате'}</button>
    </div>
  );
}
