import { beforeEach, describe, expect, it, vi } from 'vitest';
import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { POST } from '@/src/app/api/midtrans/notification/route';
import {
  canTransition,
  mapTransactionStatus,
  type DonationStatus,
} from '@/src/lib/donation-status';

vi.mock('@/src/lib/db', () => ({
  getDb: vi.fn(),
}));

import { getDb } from '@/src/lib/db';

function computeSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string,
): string {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');
}

function reconstructSql(callArgs: unknown[]): string {
  const strings = callArgs[0] as string[];
  const values = callArgs.slice(1);
  return strings.reduce(
    (acc, str, i) => acc + str + (i < values.length ? String(values[i]) : ''),
    '',
  );
}

const SERVER_KEY = 'test-server-key-12345';
const VALID_ORDER_ID = 'DONASI-12345';
const VALID_STATUS_CODE = '200';
const VALID_GROSS_AMOUNT = '50000.00';
const DB_AMOUNT = 50000;

const dbMock = vi.mocked(getDb);
let mockSql: ReturnType<typeof vi.fn>;

function buildRequest(overrides: Record<string, unknown> = {}): NextRequest {
  const defaults = {
    order_id: VALID_ORDER_ID,
    transaction_id: 'txn-001',
    transaction_status: 'settlement',
    payment_type: 'bank_transfer',
    fraud_status: 'accept',
    status_code: VALID_STATUS_CODE,
    gross_amount: VALID_GROSS_AMOUNT,
  };
  const body: Record<string, unknown> = { ...defaults, ...overrides };
  const hasSignatureOverride = Object.prototype.hasOwnProperty.call(
    overrides,
    'signature_key',
  );

  if (!hasSignatureOverride) {
    body.signature_key = computeSignature(
      String(body.order_id ?? ''),
      String(body.status_code ?? ''),
      String(body.gross_amount ?? ''),
      SERVER_KEY,
    );
  }

  return new NextRequest('http://localhost/api/midtrans/notification', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function record(
  status: DonationStatus | null = null,
  transactionId: string | null = 'txn-001',
  amount: number | string = DB_AMOUNT,
) {
  return [
    {
      midtrans_transaction_id: transactionId,
      midtrans_status: status,
      jumlah_donasi: amount,
    },
  ];
}

function prepare(selectRows: unknown[], updateRows?: unknown[]) {
  mockSql.mockResolvedValueOnce(selectRows);
  if (updateRows !== undefined) {
    mockSql.mockResolvedValueOnce(updateRows);
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  process.env.MIDTRANS_SERVER_KEY = SERVER_KEY;

  mockSql = vi.fn();
  mockSql.mockResolvedValue([]);
  dbMock.mockReturnValue(mockSql as unknown as ReturnType<typeof getDb>);
});

describe('signature verification', () => {
  it('should compute the correct SHA512 signature', () => {
    const sig = computeSignature(
      VALID_ORDER_ID,
      VALID_STATUS_CODE,
      VALID_GROSS_AMOUNT,
      SERVER_KEY,
    );
    expect(sig).toMatch(/^[a-f0-9]{128}$/);
    expect(sig).toBe(
      crypto
        .createHash('sha512')
        .update(
          `${VALID_ORDER_ID}${VALID_STATUS_CODE}${VALID_GROSS_AMOUNT}${SERVER_KEY}`,
        )
        .digest('hex'),
    );
  });

  it('should return 403 when signature has a different length', async () => {
    const res = await POST(buildRequest({ signature_key: 'short' }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Invalid signature');
    expect(mockSql).not.toHaveBeenCalled();
  });

  it('should return 403 when signature has the same length but is wrong', async () => {
    const res = await POST(buildRequest({ signature_key: '0'.repeat(128) }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Invalid signature');
    expect(mockSql).not.toHaveBeenCalled();
  });

  it('should return 400 when signature_key is missing', async () => {
    const res = await POST(buildRequest({ signature_key: undefined }));
    expect(res.status).toBe(400);
    expect(mockSql).not.toHaveBeenCalled();
  });

  it('should return 500 when MIDTRANS_SERVER_KEY is not configured', async () => {
    delete process.env.MIDTRANS_SERVER_KEY;
    const res = await POST(buildRequest());
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Server configuration error');
    expect(mockSql).not.toHaveBeenCalled();
  });

  it('should return 400 when order_id is missing', async () => {
    const res = await POST(buildRequest({ order_id: undefined }));
    expect(res.status).toBe(400);
    expect(mockSql).not.toHaveBeenCalled();
  });
});

describe('status mapping', () => {
  it('should map capture + accept to CAPTURE', () => {
    expect(mapTransactionStatus('capture', 'accept')).toBe('CAPTURE');
  });

  it('should map capture + deny to DENY', () => {
    expect(mapTransactionStatus('capture', 'deny')).toBe('DENY');
  });

  it('should map capture + challenge to PENDING', () => {
    expect(mapTransactionStatus('capture', 'challenge')).toBe('PENDING');
  });

  it('should map settlement to SETTLEMENT', () => {
    expect(mapTransactionStatus('settlement')).toBe('SETTLEMENT');
  });

  it('should map deny to DENY', () => {
    expect(mapTransactionStatus('deny')).toBe('DENY');
  });

  it('should map cancel to CANCEL', () => {
    expect(mapTransactionStatus('cancel')).toBe('CANCEL');
  });

  it('should map expire to EXPIRE', () => {
    expect(mapTransactionStatus('expire')).toBe('EXPIRE');
  });

  it('should map refund to REFUND', () => {
    expect(mapTransactionStatus('refund')).toBe('REFUND');
  });

  it('should map partial_refund to REFUND', () => {
    expect(mapTransactionStatus('partial_refund')).toBe('REFUND');
  });

  it('should map pending to PENDING', () => {
    expect(mapTransactionStatus('pending')).toBe('PENDING');
  });

  it('should default unknown statuses to PENDING', () => {
    expect(mapTransactionStatus('unknown_status')).toBe('PENDING');
  });
});

const allowedTransitions: [DonationStatus | null, DonationStatus][] = [
  [null, 'PENDING'],
  [null, 'CAPTURE'],
  [null, 'SETTLEMENT'],
  [null, 'DENY'],
  [null, 'CANCEL'],
  [null, 'EXPIRE'],
  [null, 'REFUND'],
  ['PENDING', 'PENDING'],
  ['PENDING', 'CAPTURE'],
  ['PENDING', 'SETTLEMENT'],
  ['PENDING', 'DENY'],
  ['PENDING', 'CANCEL'],
  ['PENDING', 'EXPIRE'],
  ['PENDING', 'REFUND'],
  ['CAPTURE', 'SETTLEMENT'],
  ['CAPTURE', 'REFUND'],
  ['CAPTURE', 'DENY'],
  ['CAPTURE', 'CANCEL'],
  ['SETTLEMENT', 'REFUND'],
];

const blockedTransitions: [DonationStatus | null, DonationStatus][] = [
  ['CAPTURE', 'PENDING'],
  ['CAPTURE', 'CAPTURE'],
  ['CAPTURE', 'EXPIRE'],
  ['SETTLEMENT', 'PENDING'],
  ['SETTLEMENT', 'CAPTURE'],
  ['SETTLEMENT', 'SETTLEMENT'],
  ['SETTLEMENT', 'DENY'],
  ['SETTLEMENT', 'CANCEL'],
  ['SETTLEMENT', 'EXPIRE'],
  ['DENY', 'PENDING'],
  ['DENY', 'CAPTURE'],
  ['DENY', 'SETTLEMENT'],
  ['DENY', 'DENY'],
  ['DENY', 'CANCEL'],
  ['DENY', 'EXPIRE'],
  ['DENY', 'REFUND'],
  ['CANCEL', 'PENDING'],
  ['CANCEL', 'CAPTURE'],
  ['CANCEL', 'SETTLEMENT'],
  ['CANCEL', 'DENY'],
  ['CANCEL', 'CANCEL'],
  ['CANCEL', 'EXPIRE'],
  ['CANCEL', 'REFUND'],
  ['EXPIRE', 'PENDING'],
  ['EXPIRE', 'CAPTURE'],
  ['EXPIRE', 'SETTLEMENT'],
  ['EXPIRE', 'DENY'],
  ['EXPIRE', 'CANCEL'],
  ['EXPIRE', 'EXPIRE'],
  ['EXPIRE', 'REFUND'],
  ['REFUND', 'PENDING'],
  ['REFUND', 'CAPTURE'],
  ['REFUND', 'SETTLEMENT'],
  ['REFUND', 'DENY'],
  ['REFUND', 'CANCEL'],
  ['REFUND', 'EXPIRE'],
  ['REFUND', 'REFUND'],
];

describe('canTransition', () => {
  it.each(allowedTransitions)('should allow %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each(blockedTransitions)('should block %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });
});

describe('database status update', () => {
  it('should ignore a late PENDING notification after SETTLEMENT', async () => {
    prepare(record('SETTLEMENT'));

    const res = await POST(buildRequest({ transaction_status: 'pending' }));

    expect(res.status).toBe(200);
    expect(mockSql).toHaveBeenCalledTimes(1);
  });

  it('should ignore a late SETTLEMENT notification after EXPIRE', async () => {
    prepare(record('EXPIRE'));

    const res = await POST(buildRequest({ transaction_status: 'settlement' }));

    expect(res.status).toBe(200);
    expect(mockSql).toHaveBeenCalledTimes(1);
  });

  it('should apply REFUND after SETTLEMENT without clearing paid_at', async () => {
    prepare(record('SETTLEMENT'), [{ order_id: VALID_ORDER_ID }]);

    const res = await POST(buildRequest({ transaction_status: 'refund' }));

    expect(res.status).toBe(200);
    const updateCall = reconstructSql(mockSql.mock.calls[1]);
    expect(updateCall).toContain('UPDATE donasi SET');
    expect(updateCall).toContain('REFUND');
    expect(updateCall).not.toContain('paid_at = null');
    expect(updateCall).not.toContain('paid_at =');
  });

  it('should set paid_at with COALESCE on the first SETTLEMENT', async () => {
    prepare(record('PENDING'), [{ order_id: VALID_ORDER_ID }]);

    const res = await POST(buildRequest({ transaction_status: 'settlement' }));

    expect(res.status).toBe(200);
    const updateCall = reconstructSql(mockSql.mock.calls[1]);
    expect(updateCall).toContain('UPDATE donasi SET');
    expect(updateCall).toContain('COALESCE(paid_at, CURRENT_TIMESTAMP)');
    expect(updateCall).toContain(
      'midtrans_status IS NOT DISTINCT FROM',
    );
    expect(updateCall).toContain('RETURNING order_id');
  });

  it('should update a PENDING donation to PENDING for capture + challenge', async () => {
    prepare(record('PENDING', 'txn-002'), [{ order_id: VALID_ORDER_ID }]);

    const res = await POST(
      buildRequest({ transaction_status: 'capture', fraud_status: 'challenge' }),
    );

    expect(res.status).toBe(200);
    expect(mockSql).toHaveBeenCalledTimes(2);
    const updateCall = reconstructSql(mockSql.mock.calls[1]);
    expect(updateCall).toContain('PENDING');
    expect(updateCall).not.toContain('paid_at = null');
  });

  it('should settle a PENDING donation from a challenge with COALESCE paid_at', async () => {
    prepare(record('PENDING', 'txn-002'), [{ order_id: VALID_ORDER_ID }]);

    const res = await POST(buildRequest({ transaction_status: 'settlement' }));

    expect(res.status).toBe(200);
    expect(mockSql).toHaveBeenCalledTimes(2);
    const updateCall = reconstructSql(mockSql.mock.calls[1]);
    expect(updateCall).toContain('SETTLEMENT');
    expect(updateCall).toContain('COALESCE(paid_at, CURRENT_TIMESTAMP)');
  });

  it('should reject an amount mismatch without updating', async () => {
    prepare(record());
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await POST(buildRequest({ gross_amount: '60000.00' }));

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Amount mismatch');
    expect(mockSql).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(
      '[Midtrans Webhook] Amount mismatch for order',
      VALID_ORDER_ID,
    );
  });

  it('should return 500 when the compare-and-set update returns no row', async () => {
    prepare(record('PENDING'), []);

    const res = await POST(buildRequest({ transaction_status: 'settlement' }));

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Concurrent update');
  });

  it('should skip update on duplicate notification', async () => {
    prepare(record('SETTLEMENT'));

    const res = await POST(buildRequest({ transaction_status: 'settlement' }));

    expect(res.status).toBe(200);
    expect(mockSql).toHaveBeenCalledTimes(1);
  });

  it('should skip update when order_id is not found', async () => {
    prepare([]);

    const res = await POST(buildRequest());

    expect(res.status).toBe(200);
    expect(mockSql).toHaveBeenCalledTimes(1);
  });

  it('should apply DENY for capture + deny', async () => {
    prepare(record('PENDING'), [{ order_id: VALID_ORDER_ID }]);

    const res = await POST(
      buildRequest({ transaction_status: 'capture', fraud_status: 'deny' }),
    );

    expect(res.status).toBe(200);
    const updateCall = reconstructSql(mockSql.mock.calls[1]);
    expect(updateCall).toContain('DENY');
    expect(updateCall).not.toContain('paid_at = null');
  });

  it('should return 500 when database throws', async () => {
    dbMock.mockImplementationOnce(() => {
      throw new Error('DB connection failed');
    });

    const res = await POST(buildRequest());

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Internal server error');
  });
});
