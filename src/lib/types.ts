export const ITEM_CATEGORIES = [
  'Electronics',
  'Bags',
  'Wallets',
  'Documents',
  'Keys',
  'Clothing',
  'Accessories',
  'Books',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export type ItemReportType = 'lost' | 'found';

export type InvestigationStatus = 'investigating' | 'matched' | 'recovered' | 'closed';

export type MatchStatus = 'pending' | 'verified' | 'rejected' | 'recovered';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  authProvider: 'google' | 'email';
  createdAt: string;
}

export interface ItemReport {
  id: number;
  reportCode: string;
  type: ItemReportType;
  userId: number | null;
  reporterName: string;
  reporterEmail: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  imageUrl: string | null;
  location: string;
  eventDate: string;
  distinguishingFeatures: string | null;
  conditionOrStatus: string | null;
  additionalInfo: string | null;
  investigationStatus: InvestigationStatus;
  createdAt: string;
}

export interface ItemMatch {
  id: number;
  lostItemId: number;
  foundItemId: number;
  confidenceScore: number;
  visualScore: number;
  locationScore: number;
  descriptionScore: number;
  aiReasoning: string;
  matchedSignals: string[];
  status: MatchStatus;
  createdAt: string;
  lostItem?: ItemReport;
  foundItem?: ItemReport;
}

export interface UserNotification {
  id: number;
  userId: number;
  title: string;
  message: string;
  relatedItemId: number | null;
  relatedMatchId: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface PlatformStats {
  itemsReported: number;
  successfulMatches: number;
  itemsRecovered: number;
  activeInvestigations: number;
}

export interface ReportFormInput {
  type: ItemReportType;
  itemName: string;
  category: ItemCategory;
  description: string;
  imageUrl: string;
  location: string;
  eventDate: string;
  distinguishingFeatures: string;
  conditionOrStatus: string;
  additionalInfo: string;
  reporterName: string;
  reporterEmail: string;
}

export type AppView =
  | 'home'
  | 'report-lost'
  | 'report-found'
  | 'discover'
  | 'how-it-works'
  | 'dashboard';
