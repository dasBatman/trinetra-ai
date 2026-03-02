import { GoogleGenAI } from "@google/genai";
import { UPITransaction } from "../types";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY! });

export const analyzeTransaction = async (transaction: UPITransaction) => {
  const prompt = `
    Analyze this UPI transaction for potential fraud. 
    Transaction Details:
    - ID: ${transaction.id}
    - Amount: ₹${transaction.amount}
    - Sender: ${transaction.senderVPA}
    - Receiver: ${transaction.receiverVPA}
    - Location: ${transaction.location}
    - Risk Score: ${transaction.riskScore}/100
    - Flags: ${transaction.flags.join(', ')}

    Provide a concise professional assessment (max 150 words) explaining why this was flagged and what the next steps should be for the security team. Use a technical but readable tone.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("AI Analysis failed:", error);
    return "Unable to perform AI analysis at this moment. Please check system logs.";
  }
};

export const getFraudTrends = async (transactions: UPITransaction[]) => {
  const summary = transactions.map(t => ({
    amount: t.amount,
    risk: t.riskLevel,
    flags: t.flags
  }));

  const prompt = `
    Based on these recent UPI transactions, identify any emerging fraud patterns or trends.
    Data: ${JSON.stringify(summary)}
    
    Provide 3 bullet points of actionable insights for a bank's fraud prevention unit.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    return "Trend analysis unavailable.";
  }
};
