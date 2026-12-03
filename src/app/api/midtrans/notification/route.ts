import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/src/lib/db';
import {
  canTransition,
  mapTransactionStatus,
  type DonationStatus,
} from '@/src/lib/donation-status';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      order_id,
      transaction_id,
      transaction_status,
      payment_type,
      fraud_status,
      signature_key,
      status_code,
      gross_amount,
    } = body;

    if (!order_id || !signature_key) {
      return NextResponse.json(
        { error: 'Invalid notification payload' },
        { status: 400 }
      );
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      console.error('[Midtrans Webhook] MIDTRANS_SERVER_KEY not configured');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex');
    const expectedBuffer = Buffer.from(expectedSignature);
    const receivedBuffer = Buffer.from(String(signature_key));

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      console.error('[Midtrans Webhook] Invalid signature for order:', order_id);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 403 }
      );
    }

    const finalStatus = mapTransactionStatus(transaction_status, fraud_status);
    const sql = getDb();

    const [existingRecord] = await sql`
      SELECT midtrans_transaction_id, midtrans_status, jumlah_donasi
      FROM donasi WHERE order_id = ${order_id}
    ` as {
      midtrans_transaction_id: string | null;
      midtrans_status: DonationStatus | null;
      jumlah_donasi: number | string;
    }[];

    if (!existingRecord) {
      console.log(`[Midtrans Webhook] Order ${order_id} not found, skipping`);
      return NextResponse.json({ status: 'ok' });
    }

    const donationAmount = Math.round(Number(existingRecord.jumlah_donasi));
    const notificationAmount = Math.round(Number(gross_amount));
    if (
      !Number.isFinite(donationAmount) ||
      !Number.isFinite(notificationAmount) ||
      donationAmount !== notificationAmount
    ) {
      console.error('[Midtrans Webhook] Amount mismatch for order', order_id);
      return NextResponse.json(
        { error: 'Amount mismatch' },
        { status: 400 }
      );
    }

    if (
      existingRecord.midtrans_transaction_id === transaction_id &&
      existingRecord.midtrans_status === finalStatus
    ) {
      console.log(
        `[Midtrans Webhook] Duplicate notification for ${order_id} ` +
        `(transaction: ${transaction_id}, status: ${finalStatus}), skipping`
      );
      return NextResponse.json({ status: 'ok' });
    }

    const fromStatus = existingRecord.midtrans_status;
    if (!canTransition(fromStatus, finalStatus)) {
      console.warn(
        `[Midtrans Webhook] Invalid status transition for ${order_id}: ` +
        `${fromStatus} -> ${finalStatus}`
      );
      return NextResponse.json({ status: 'ok' });
    }

    const isSettled = finalStatus === 'SETTLEMENT' || finalStatus === 'CAPTURE';
    const result = isSettled
      ? await sql`
          UPDATE donasi SET
            midtrans_transaction_id = ${transaction_id || null},
            midtrans_payment_type = ${payment_type || null},
            midtrans_status = ${finalStatus},
            paid_at = COALESCE(paid_at, CURRENT_TIMESTAMP),
            updated_at = CURRENT_TIMESTAMP
          WHERE order_id = ${order_id}
            AND midtrans_status IS NOT DISTINCT FROM ${fromStatus}
          RETURNING order_id
        `
      : await sql`
          UPDATE donasi SET
            midtrans_transaction_id = ${transaction_id || null},
            midtrans_payment_type = ${payment_type || null},
            midtrans_status = ${finalStatus},
            updated_at = CURRENT_TIMESTAMP
          WHERE order_id = ${order_id}
            AND midtrans_status IS NOT DISTINCT FROM ${fromStatus}
          RETURNING order_id
        `;

    const returnedRows = Array.isArray(result) ? result : result.rows;
    if (!returnedRows || returnedRows.length === 0) {
      console.error(
        '[Midtrans Webhook] Concurrent update detected for order',
        order_id
      );
      return NextResponse.json(
        { error: 'Concurrent update' },
        { status: 500 }
      );
    }

    console.log(`[Midtrans Webhook] Order ${order_id} updated to ${finalStatus}`);
    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    console.error('[Midtrans Webhook Error]', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
