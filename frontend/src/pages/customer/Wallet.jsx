
import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageHeader, Spinner, fmtDateTime, pkr } from '../../components/ui';

export default function Wallet() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [amount, setAmount] = useState(1000);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api.get('/wallet');
      setData(r.data);
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const topup = async () => {
    try {
      setLoading(true);
      await api.post('/wallet/topup', { amount: Number(amount) });
      toast('Wallet topped up (simulated)', 'success');
      await load();
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setLoading(false);
    }
  };

  const viewReceipt = async (bookingId) => {
    try {
      const response = await api.get(`/wallet/receipt/${bookingId}`);
      const receipt = response.data.receipt;

      const receiptWindow = window.open('', '_blank');

      if (!receiptWindow) {
        toast('Please allow pop-ups to view receipt', 'error');
        return;
      }

      receiptWindow.document.write(`
        <html>
          <head>
            <title>Payment Receipt - ${receipt.receiptNo}</title>
            <style>
              body { font-family: Arial; padding: 30px; color: #222; }
              .receipt { max-width: 500px; margin: auto; border: 1px solid #ddd; padding: 25px; border-radius: 12px; }
              h2 { text-align: center; }
              .line { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #eee; }
              button { margin-top: 20px; padding: 10px 20px; cursor: pointer; }
            </style>
          </head>
          <body>
            <div class="receipt">
              <h2>Sahulat Payment Receipt</h2>
              <div class="line"><span>Receipt No</span><b>${receipt.receiptNo}</b></div>
              <div class="line"><span>Tracking No</span><b>${receipt.trackingNo}</b></div>
              <div class="line"><span>Service</span><b>${receipt.serviceName || '-'}</b></div>
              <div class="line"><span>Amount</span><b>PKR ${receipt.amount}</b></div>
              <div class="line"><span>Method</span><b>${receipt.method}</b></div>
              <div class="line"><span>Status</span><b>${receipt.status}</b></div>
              <div class="line"><span>Date</span><b>${new Date(receipt.date).toLocaleString()}</b></div>
              <button onclick="window.print()">Print Receipt</button>
            </div>
          </body>
        </html>
      `);

      receiptWindow.document.close();
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };

  if (!data) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Sahulat Wallet"
        subtitle="Simulated balance. No real money moves."
      />

      <div className="grid gap-6 md:grid-cols-3">
        <div className="card md:col-span-1">
          <p className="text-sm text-slate-500">Balance</p>

          <p className="mt-1 text-3xl font-extrabold text-brand-700">
            {pkr(data.wallet.balance)}
          </p>

          <label className="label mt-5">Add money</label>

          <div className="flex gap-2">
            <input
              className="input"
              type="number"
              min="100"
              step="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <button
              className="btn-primary"
              onClick={topup}
              disabled={loading}
            >
              {loading ? 'Please wait...' : 'Top up'}
            </button>
          </div>
        </div>

        <div className="card md:col-span-2">
          <h2 className="mb-3 font-semibold">Transactions</h2>

          {data.transactions.length === 0 && (
            <p className="text-sm text-slate-500">
              No transactions yet.
            </p>
          )}

          <ul className="divide-y">
            {data.transactions.map((t) => (
              <li
                key={t._id}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium capitalize">{t.type}</p>

                  <p className="text-xs text-slate-400">
                    {t.note} · {fmtDateTime(t.createdAt)}
                  </p>

                  {t.type === 'payment' && t.payment && (
                    <p className="text-xs text-brand-700">
                      Payment transaction
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p
                    className={`font-semibold ${t.amount < 0
                        ? 'text-red-600'
                        : 'text-emerald-600'
                      }`}
                  >
                    {t.amount < 0 ? '-' : '+'}
                    {pkr(Math.abs(t.amount))}
                  </p>

                  <p className="text-xs text-slate-400">
                    bal {pkr(t.balanceAfter)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
