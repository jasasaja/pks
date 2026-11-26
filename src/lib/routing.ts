import { HUMAS_WHATSAPP } from '@/src/lib/constants';

export interface RoutingDetails {
  assigned_to: string;
  staff_phone: string;
}

export const ROUTING_MAP: Record<string, RoutingDetails> = {
  Pamekasan:  { assigned_to: 'Staf Ahli Suryono (Dapil 1)',          staff_phone: HUMAS_WHATSAPP },
  Tlanakan:   { assigned_to: 'Staf Ahli Suryono (Dapil 1)',          staff_phone: HUMAS_WHATSAPP },
  Proppo:     { assigned_to: 'Staf Ahli H. Imam Ghozali (Dapil 2)',  staff_phone: HUMAS_WHATSAPP },
  Palengaan:  { assigned_to: 'Staf Ahli H. Imam Ghozali (Dapil 2)',  staff_phone: HUMAS_WHATSAPP },
  Batumarmar: { assigned_to: 'Staf Ahli Juma\'ah (Dapil 3)',        staff_phone: HUMAS_WHATSAPP },
  Pasean:     { assigned_to: 'Staf Ahli Juma\'ah (Dapil 3)',        staff_phone: HUMAS_WHATSAPP },
  Waru:       { assigned_to: 'Staf Ahli Juma\'ah (Dapil 3)',        staff_phone: HUMAS_WHATSAPP },
  Galis:      { assigned_to: 'Staf Ahli Ita Kusmita (Dapil 5)',     staff_phone: HUMAS_WHATSAPP },
  Larangan:   { assigned_to: 'Staf Ahli Ita Kusmita (Dapil 5)',     staff_phone: HUMAS_WHATSAPP },
  Pademawu:   { assigned_to: 'Staf Ahli Ita Kusmita (Dapil 5)',     staff_phone: HUMAS_WHATSAPP },
};

export const DEFAULT_ROUTING: RoutingDetails = {
  assigned_to: 'Humas DPD PKS Pamekasan (Default)',
  staff_phone: HUMAS_WHATSAPP,
};

export function determineRoutingDetails(kecamatan: string): RoutingDetails {
  return ROUTING_MAP[kecamatan] ?? DEFAULT_ROUTING;
}
