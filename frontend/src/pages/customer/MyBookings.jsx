
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { useSocketEvent } from '../../context/SocketContext';
import {
  Empty,
  PageHeader,
  Spinner,
  StatusBadge,
  pkr,
} from '../../components/ui';

export default function MyBookings() {
  const toast = useToast();

  const [bookings, setBookings] = useState(null);
  const [payingId, setPayingId] = useState(null);

  // Keep the same key if a payment request needs to be retried.
  const paymentKeys = useRef({});

  const load = useCallback(async () => {
    try {
      const response = await api.get('/bookings');
      setBookings(response.data.bookings);
    } catch (error) {
      toast(errMsg(error), 'error');
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  useSocketEvent('booking:updated', load);

  const payNow = async (booking) => {
    const confirmed = window.confirm(
      `Pay ${pkr(booking.price)} for ${booking.serviceName} using your Sahulat Wallet?`
    );

    if (!confirmed) return;

    // Reuse the same key if the previous request failed.
    if (!paymentKeys.current[booking._id]) {
      paymentKeys.current[booking._id] =
        globalThis.crypto?.randomUUID?.() ||
        `payment-${booking._id}-${Date.now()}-${Math.random()}`;
    }

    const idempotencyKey = paymentKeys.current[booking._id];

    try {
      setPayingId(booking._id);

      const response = await api.post(
        `/wallet/pay/${booking._id}`,
        {},
        {
          headers: {
            'Idempotency-Key': idempotencyKey,
          },
        }
      );

      delete paymentKeys.current[booking._id];

      toast(
        response.data.message || 'Payment successful!',
        'success'
      );

      await load();
    } catch (error) {
      toast(errMsg(error), 'error');
    } finally {
      setPayingId(null);
    }
  };

  const viewReceipt = async (bookingId) => {
    try {
      const response = await api.get(
        `/wallet/receipt/${bookingId}`
      );

      const receipt = response.data.receipt;
      const receiptWindow = window.open('', '_blank');

      if (!receiptWindow) {
        toast('Please allow pop-ups to view receipt', 'error');
        return;
      }

      const doc = receiptWindow.document;
      doc.title = 'Sahulat Payment Receipt';

      const heading = doc.createElement('h2');
      heading.textContent = 'Sahulat Payment Receipt';
      doc.body.appendChild(heading);

      const details = [
        ['Receipt Number', receipt.receiptNo],
        ['Tracking Number', receipt.trackingNo],
        ['Service', receipt.serviceName || '-'],
        ['Amount', pkr(receipt.amount)],
        ['Payment Method', receipt.method],
        ['Payment Status', receipt.status],
        ['Date', new Date(receipt.date).toLocaleString()],
      ];

      details.forEach(([label, value]) => {
        const row = doc.createElement('p');
        row.textContent = `${label}: ${value}`;
        doc.body.appendChild(row);
      });

      const style = doc.createElement('style');
      style.textContent =
        'body{font-family:Arial,sans-serif;max-width:550px;margin:40px auto;padding:20px;border:1px solid #ddd;border-radius:12px}h2{text-align:center}p{padding:10px;border-bottom:1px solid #eee}';
      doc.head.appendChild(style);

      const printButton = doc.createElement('button');
      printButton.textContent = 'Print Receipt';
      printButton.onclick = () => receiptWindow.print();
      doc.body.appendChild(printButton);
    } catch (error) {
      toast(errMsg(error), 'error');
    }
  };

  if (!bookings) return <Spinner />;

  return (
    <>
      <PageHeader
        title="My bookings"
        subtitle="Status changes appear here live."
      >
        <Link to="/services" className="btn-primary">
          + New booking
        </Link>
      </PageHeader>

      {bookings.length === 0 ? (
        <Empty>
          No bookings yet.{' '}
          <Link
            className="font-semibold text-brand-700"
            to="/services"
          >
            Book a service
          </Link>
        </Empty>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="card flex flex-wrap items-center justify-between gap-4"
            >
              <Link
                to={`/bookings/${b._id}`}
                className="min-w-0 flex-1 hover:text-brand-700"
              >
                <p className="text-xs font-semibold text-slate-400">
                  {b.trackingNo}
                </p>

                <p className="font-semibold">{b.serviceName}</p>

                <p className="text-xs text-slate-500">
                  {b.area} · {b.scheduledDate} {b.slot}
                  {b.provider
                    ? ` · ${b.provider.name}`
                    : ' · waiting for a provider'}
                </p>
              </Link>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium">
                  {pkr(b.price)}
                </span>

                <StatusBadge status={b.paymentStatus} />
                <StatusBadge status={b.status} />

                {b.paymentStatus === 'unpaid' ? (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={payingId !== null}
                    onClick={() => payNow(b)}
                  >
                    {payingId === b._id
                      ? 'Processing...'
                      : 'Pay Now'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => viewReceipt(b._id)}
                  >
                    View Receipt
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
