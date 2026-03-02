import { UPITransaction, RiskLevel } from './types';

const VPAs = [
  'user1@okaxis', 'merchant.store@paytm', 'rahul.99@ybl', 'swiggy.order@icici',
  'amazon.pay@apl', 'friend.pay@oksbi', 'electricity.bill@bbps', 'scammer.pro@unknown'
];

const locations = ['Mumbai, MH', 'Bangalore, KA', 'Delhi, DL', 'Hyderabad, TG', 'Chennai, TN', 'Unknown (VPN)', 'Lagos, NG', 'Moscow, RU'];

export const generateMockTransaction = (isFraud = false): UPITransaction => {
  const id = `TXN${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  const amount = isFraud ? Math.floor(Math.random() * 50000) + 10000 : Math.floor(Math.random() * 5000) + 10;
  const riskScore = isFraud ? Math.floor(Math.random() * 40) + 60 : Math.floor(Math.random() * 30);
  
  let riskLevel: RiskLevel = 'low';
  if (riskScore > 85) riskLevel = 'critical';
  else if (riskScore > 70) riskLevel = 'high';
  else if (riskScore > 40) riskLevel = 'medium';

  const flags = [];
  if (isFraud) {
    if (amount > 20000) flags.push('High Value Transaction');
    if (Math.random() > 0.5) flags.push('Unusual Location');
    if (Math.random() > 0.7) flags.push('New Device Fingerprint');
    if (Math.random() > 0.8) flags.push('Velocity Alert (3 txns/min)');
  }

  return {
    id,
    timestamp: new Date().toISOString(),
    senderVPA: VPAs[Math.floor(Math.random() * VPAs.length)],
    receiverVPA: isFraud ? 'suspicious.node@unknown' : VPAs[Math.floor(Math.random() * VPAs.length)],
    amount,
    location: isFraud && Math.random() > 0.5 ? locations[Math.floor(Math.random() * 3) + 5] : locations[Math.floor(Math.random() * 5)],
    deviceFingerprint: Math.random().toString(36).substr(2, 12),
    riskScore,
    riskLevel,
    status: riskLevel === 'critical' ? 'blocked' : riskLevel === 'high' ? 'flagged' : 'approved',
    flags
  };
};

export const initialTransactions: UPITransaction[] = Array.from({ length: 15 }, (_, i) => generateMockTransaction(i % 5 === 0));
