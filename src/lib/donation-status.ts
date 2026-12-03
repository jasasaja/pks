export type DonationStatus =
  | 'PENDING'
  | 'CAPTURE'
  | 'SETTLEMENT'
  | 'DENY'
  | 'CANCEL'
  | 'EXPIRE'
  | 'REFUND';

export function mapTransactionStatus(
  transactionStatus: string,
  fraudStatus?: string,
): DonationStatus {
  switch (transactionStatus) {
    case 'capture':
      if (fraudStatus === 'accept') {
        return 'CAPTURE';
      }
      if (fraudStatus === 'challenge') {
        return 'PENDING';
      }
      return 'DENY';
    case 'settlement':
      return 'SETTLEMENT';
    case 'deny':
      return 'DENY';
    case 'cancel':
    case 'expire':
      return transactionStatus.toUpperCase() as DonationStatus;
    case 'refund':
    case 'partial_refund':
      return 'REFUND';
    default:
      return 'PENDING';
  }
}

export function canTransition(
  from: DonationStatus | null,
  to: DonationStatus,
): boolean {
  const current = from ?? 'PENDING';

  if (current === 'PENDING') {
    return true;
  }
  if (current === 'CAPTURE') {
    return to === 'SETTLEMENT' || to === 'REFUND' || to === 'DENY' || to === 'CANCEL';
  }
  if (current === 'SETTLEMENT') {
    return to === 'REFUND';
  }
  return false;
}
