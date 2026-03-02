export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface UPITransaction {
  id: string;
  timestamp: string;
  senderVPA: string;
  receiverVPA: string;
  amount: number;
  location: string;
  deviceFingerprint: string;
  riskScore: number; // 0 to 100
  riskLevel: RiskLevel;
  status: 'pending' | 'approved' | 'flagged' | 'blocked';
  flags: string[];
}

export interface FraudStats {
  totalTransactions: number;
  flaggedCount: number;
  blockedCount: number;
  totalVolume: number;
  fraudVolume: number;
}
