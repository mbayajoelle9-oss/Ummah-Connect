export const Roles = ['SUPER_ADMIN','IMAM','AGENT','SOCIAL','MEMBER','PARTNER'] as const;
export type Role = (typeof Roles)[number];
export type Channel = 'PUSH' | 'SMS' | 'WHATSAPP' | 'INTERNAL';
export type Locale = 'fr' | 'ar' | 'en' | 'ln' | 'sw';
export interface DashboardSummary {
  members: number; newMembers30d: number; mosques: number; events: number;
  messagesSent: number; smsDeliveryRate: number | null;
}
