import React, { useState, useEffect, useMemo } from 'react';
import { 
  Shield, 
  ShieldCheck,
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Activity, 
  Search, 
  Filter, 
  TrendingUp, 
  Clock,
  MapPin,
  Smartphone,
  ArrowRight,
  Info,
  RefreshCw,
  Zap,
  ShieldAlert,
  Sun,
  Moon,
  HelpCircle,
  ChevronRight,
  Download,
  Share2,
  MoreHorizontal,
  LayoutDashboard,
  History,
  Settings,
  Bell
} from 'lucide-react';
import { 
  AreaChart, 
  Area,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { UPITransaction, RiskLevel } from './types';
import { initialTransactions, generateMockTransaction } from './mockData';
import { analyzeTransaction, getFraudTrends } from './services/aiService';
import { cn } from './lib/utils';
import Markdown from 'react-markdown';

const RiskBadge = ({ level }: { level: RiskLevel }) => {
  const styles = {
    low: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    medium: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    high: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    critical: "bg-red-500/10 text-red-500 border-red-500/20",
  };

  return (
    <span className={cn("px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border flex items-center gap-1.5 w-fit", styles[level])}>
      <div className={cn("w-1.5 h-1.5 rounded-full", styles[level].split(' ')[1].replace('text', 'bg'))} />
      {level}
    </span>
  );
};

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [showHelp, setShowHelp] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [transactions, setTransactions] = useState<UPITransaction[]>(initialTransactions);
  const [selectedTxn, setSelectedTxn] = useState<UPITransaction | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [trends, setTrends] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(true);
  const [currentTab, setCurrentTab] = useState('Home');
  const [filterLevel, setFilterLevel] = useState<RiskLevel | 'all'>('all');
  const [chartMode, setChartMode] = useState<'realtime' | 'historical'>('realtime');
  const [notifications, setNotifications] = useState<{id: number, message: string, type: 'success' | 'error'}[]>([]);

  const clearHistory = () => {
    setTransactions([]);
    setSelectedTxn(null);
    addNotification("Transaction history cleared.");
  };

  const resetSettings = () => {
    addNotification("Settings reset to default.");
  };

  const manualRefresh = () => {
    const isFraud = Math.random() > 0.85;
    const newTxn = generateMockTransaction(isFraud);
    setTransactions(prev => [newTxn, ...prev.slice(0, 49)]);
    addNotification("Feed refreshed manually.");
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    addNotification(`${label} copied to clipboard.`);
  };

  const handleFlag = (id: string) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, status: 'flagged', riskLevel: 'high' } : t));
    if (selectedTxn?.id === id) {
      setSelectedTxn(prev => prev ? { ...prev, status: 'flagged', riskLevel: 'high' } : null);
    }
    addNotification(`Transaction ${id} flagged for review.`, 'error');
  };

  const addNotification = (message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 3000);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Stats calculation
  const stats = useMemo(() => {
    const total = transactions.length;
    const flagged = transactions.filter(t => t.status === 'flagged').length;
    const blocked = transactions.filter(t => t.status === 'blocked').length;
    const volume = transactions.reduce((acc, t) => acc + t.amount, 0);
    const fraudVolume = transactions.filter(t => t.riskLevel === 'high' || t.riskLevel === 'critical')
                                   .reduce((acc, t) => acc + t.amount, 0);
    
    return { total, flagged, blocked, volume, fraudVolume };
  }, [transactions]);

  // Simulated real-time feed
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      const isFraud = Math.random() > 0.85;
      const newTxn = generateMockTransaction(isFraud);
      setTransactions(prev => [newTxn, ...prev.slice(0, 49)]);
    }, 5000);
    return () => clearInterval(interval);
  }, [isLive]);

  const handleTxnClick = async (txn: UPITransaction) => {
    setSelectedTxn(txn);
    setIsAnalyzing(true);
    setAiAnalysis(null);
    const analysis = await analyzeTransaction(txn);
    setAiAnalysis(analysis);
    setIsAnalyzing(false);
  };

  const handleApprove = (id: string) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, status: 'approved', riskLevel: 'low', riskScore: Math.min(t.riskScore, 10) } : t));
    if (selectedTxn?.id === id) {
      setSelectedTxn(prev => prev ? { ...prev, status: 'approved', riskLevel: 'low', riskScore: Math.min(prev.riskScore, 10) } : null);
    }
    addNotification(`Transaction ${id} approved successfully.`);
  };

  const handleBlock = (id: string) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, status: 'blocked', riskLevel: 'critical', riskScore: 100 } : t));
    if (selectedTxn?.id === id) {
      setSelectedTxn(prev => prev ? { ...prev, status: 'blocked', riskLevel: 'critical', riskScore: 100 } : null);
    }
    addNotification(`Transaction ${id} blocked and reported.`, 'error');
  };

  const exportReport = () => {
    const headers = ['ID', 'Timestamp', 'Sender', 'Receiver', 'Amount', 'Risk Level', 'Status'];
    const rows = transactions.map(t => [
      t.id,
      new Date(t.timestamp).toISOString(),
      t.senderVPA,
      t.receiverVPA,
      t.amount,
      t.riskLevel,
      t.status
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `trinetra_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addNotification("Report exported successfully.");
  };

  const fetchTrends = async () => {
    const trendData = await getFraudTrends(transactions.slice(0, 20));
    setTrends(trendData);
  };

  useEffect(() => {
    fetchTrends();
  }, []);

  return (
    <div className={cn(
      "min-h-screen font-sans selection:bg-indigo-500/30 transition-colors duration-300 bg-mesh-professional pb-20",
      theme === 'dark' ? "bg-[#020617] text-slate-200" : "bg-white text-slate-900"
    )}>
      {/* Notifications */}
      <div className="fixed top-20 right-6 z-[110] space-y-3 pointer-events-none">
        <AnimatePresence>
          {notifications.map(n => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.9 }}
              className={cn(
                "px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-3 min-w-[280px] pointer-events-auto",
                n.type === 'success' 
                  ? (theme === 'dark' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-emerald-50 border-emerald-100 text-emerald-700")
                  : (theme === 'dark' ? "bg-red-500/10 border-red-500/20 text-red-400" : "bg-red-50 border-red-100 text-red-700")
              )}
            >
              {n.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
              <span className="text-sm font-bold">{n.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Help Modal */}
      <AnimatePresence>
        {showHelp && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowHelp(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className={cn(
                "max-w-md w-full p-8 rounded-3xl border shadow-2xl relative overflow-hidden",
                theme === 'dark' ? "bg-[#0f172a] border-white/10" : "bg-white border-slate-200"
              )}
              onClick={e => e.stopPropagation()}
            >
              <div className="absolute -top-10 -left-10 w-32 h-32 bg-indigo-500/10 blur-[60px] rounded-full" />
              
              <div className="flex items-center justify-between mb-6 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                    <Info className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold">Risk Assessment Guide</h3>
                </div>
                <button onClick={() => setShowHelp(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full transition-colors">
                  <XCircle className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="space-y-6 relative z-10">
                <div>
                  <h4 className="text-sm font-bold mb-2 text-indigo-400 uppercase tracking-wider">What is this?</h4>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    TrinetraAI is like a digital security guard for your money. It uses Artificial Intelligence (AI) to watch your UPI payments in real-time and stop scammers before they can take your money.
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-bold mb-2 text-indigo-400 uppercase tracking-wider">How it works:</h4>
                  <div className="space-y-3">
                    {[
                      { step: "1", title: "Monitor", desc: "We watch every payment as it happens." },
                      { step: "2", title: "Analyze", desc: "Our AI looks for suspicious patterns or known scammers." },
                      { step: "3", title: "Protect", desc: "We flag or block risky payments to keep you safe." },
                    ].map((item) => (
                      <div key={item.step} className="flex gap-3">
                        <div className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold shrink-0">
                          {item.step}
                        </div>
                        <div>
                          <div className="text-xs font-bold">{item.title}</div>
                          <div className="text-[11px] text-slate-500">{item.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-bold mb-2 text-indigo-400 uppercase tracking-wider">Safety Levels:</h4>
                  <div className="grid gap-2">
                    {[
                      { level: 'low' as RiskLevel, desc: "Safe! This is a normal payment." },
                      { level: 'medium' as RiskLevel, desc: "Caution. Something looks slightly unusual." },
                      { level: 'high' as RiskLevel, desc: "Warning! This looks like a potential scam." },
                      { level: 'critical' as RiskLevel, desc: "Danger! This is almost certainly a fraud attempt." },
                    ].map((item) => (
                      <div key={item.level} className={cn(
                        "p-3 rounded-xl border flex items-start gap-3 transition-all",
                        theme === 'dark' ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-100 shadow-sm"
                      )}>
                        <div className="flex-1">
                          <div className="mb-1"><RiskBadge level={item.level} /></div>
                          <p className="text-[10px] text-slate-500 leading-tight font-medium">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowHelp(false)}
                className="w-full mt-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-500/30 relative z-10"
              >
                Close Guide
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className={cn(
        "border-b sticky top-0 z-50 backdrop-blur-xl transition-colors duration-300",
        theme === 'dark' ? "border-white/5 bg-black/40" : "border-slate-200 bg-white/80"
      )}>
        <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.3)]">
              <Shield className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className={cn("font-bold text-lg tracking-tight", theme === 'dark' ? "text-white" : "text-slate-900")}>
                Trinetra<span className="text-indigo-500">AI</span>
              </h1>
              <p className="text-[10px] text-slate-500 font-mono uppercase tracking-[0.2em]">AI-Powered Scam Protection</p>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <nav className="hidden lg:flex items-center gap-6">
              {[
                { id: 'Home', label: 'Home', icon: LayoutDashboard },
                { id: 'History', label: 'History', icon: History },
                { id: 'Alerts', label: 'Alerts', icon: Bell },
                { id: 'Settings', label: 'Settings', icon: Settings },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentTab(item.id);
                    if (item.id === 'Alerts') setFilterLevel('high');
                    else if (item.id === 'Home') setFilterLevel('all');
                    addNotification(`Switched to ${item.label} view.`);
                  }}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg transition-all relative",
                    currentTab === item.id 
                      ? "text-indigo-500 bg-indigo-500/10" 
                      : (theme === 'dark' ? "text-slate-400 hover:text-white hover:bg-white/5" : "text-slate-600 hover:bg-slate-100")
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">{item.label}</span>
                  {item.id === 'Alerts' && stats.flagged > 0 && (
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                  )}
                </button>
              ))}
            </nav>
            <div className="h-6 w-px bg-white/10 hidden lg:block" />
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowHelp(true)}
              className={cn(
                "p-2 border rounded-lg transition-colors flex items-center gap-2",
                theme === 'dark' ? "bg-white/5 border-white/10 text-slate-400 hover:text-white" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
              )}
            >
              <HelpCircle className="w-5 h-5" />
              <span className="text-xs font-bold hidden md:block">Guide</span>
            </button>
            <button 
              onClick={toggleTheme}
              className={cn(
                "p-2 border rounded-lg transition-colors text-slate-400 hover:text-white",
                theme === 'dark' ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"
              )}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg border",
              theme === 'dark' ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"
            )}>
              <div className={cn("w-2 h-2 rounded-full", isLive ? "bg-emerald-500 animate-pulse" : "bg-slate-600")} />
              <span className="text-xs font-medium text-slate-400">{isLive ? 'LIVE' : 'PAUSED'}</span>
            </div>
            <button 
              onClick={() => setIsLive(!isLive)}
              className={cn(
                "p-2 rounded-lg transition-colors text-slate-400 hover:text-white",
                theme === 'dark' ? "hover:bg-white/5" : "hover:bg-slate-100"
              )}
            >
              <RefreshCw className={cn("w-5 h-5", isLive && "animate-spin-slow")} />
            </button>
          </div>
        </div>
      </div>
    </header>

      <main className="max-w-[1600px] mx-auto p-6 space-y-6">
        {currentTab === 'Settings' ? (
          <div className="grid grid-cols-12 gap-6">
            <div className={cn(
              "col-span-12 lg:col-span-8 border rounded-2xl p-8 transition-colors duration-300",
              theme === 'dark' ? "bg-white/[0.03] border-white/10" : "bg-white border-slate-200 shadow-sm"
            )}>
              <h2 className="text-2xl font-bold mb-6">System Settings</h2>
              <div className="space-y-8">
                {[
                  { title: 'AI Sensitivity', desc: 'Adjust how aggressive the AI is at flagging transactions.', value: 'High' },
                  { title: 'Auto-Block', desc: 'Automatically block transactions with risk scores above 90.', value: 'Enabled' },
                  { title: 'Notifications', desc: 'Receive alerts for high-risk transactions on your device.', value: 'On' },
                  { title: 'Biometric Auth', desc: 'Require fingerprint/face ID for approving large payments.', value: 'Enabled' },
                ].map((s, i) => (
                  <div key={i} className="flex items-center justify-between pb-6 border-b border-white/5 last:border-0">
                    <div>
                      <h4 className="font-bold text-sm">{s.title}</h4>
                      <p className="text-xs text-slate-500">{s.desc}</p>
                    </div>
                    <button 
                      onClick={() => addNotification(`${s.title} updated.`)}
                      className={cn(
                        "px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest border transition-all",
                        theme === 'dark' ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                      )}
                    >
                      {s.value}
                    </button>
                  </div>
                ))}
                <div className="pt-4 flex gap-4">
                  <button 
                    onClick={clearHistory}
                    className="flex-1 py-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl font-bold text-xs hover:bg-red-500/20 transition-all"
                  >
                    Clear History
                  </button>
                  <button 
                    onClick={resetSettings}
                    className={cn(
                      "flex-1 py-3 border rounded-xl font-bold text-xs transition-all",
                      theme === 'dark' ? "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    Reset Settings
                  </button>
                </div>
              </div>
            </div>
            <div className="col-span-12 lg:col-span-4 space-y-6">
              <div className={cn(
                "border rounded-2xl p-6 transition-colors duration-300",
                theme === 'dark' ? "bg-indigo-500/10 border-indigo-500/20" : "bg-indigo-50 border-indigo-100"
              )}>
                <h3 className="font-bold mb-2">Security Score</h3>
                <div className="text-4xl font-bold text-indigo-500 mb-4">98/100</div>
                <p className="text-xs text-slate-500">Your current configuration provides maximum protection against UPI scams.</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Quick Summary Banner */}
            {currentTab === 'Home' && (
              <div className={cn(
                "p-6 rounded-2xl border flex flex-col md:flex-row items-center justify-between gap-6",
                theme === 'dark' ? "bg-indigo-500/10 border-indigo-500/20" : "bg-indigo-50 border-indigo-100"
              )}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                    <ShieldCheck className="text-white w-6 h-6" />
                  </div>
                  <div>
                    <h2 className={cn("text-lg font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>Your Money is Safe</h2>
                    <p className="text-sm text-slate-500">Our AI has checked {stats.total} payments. We've flagged {stats.flagged} suspicious ones for you to review.</p>
                  </div>
                </div>
                <div className="flex gap-4 w-full md:w-auto">
                  <button 
                    onClick={() => setShowHelp(true)}
                    className="flex-1 md:flex-none px-6 py-2.5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-500 transition-colors shadow-md flex items-center justify-center gap-2"
                  >
                    <HelpCircle className="w-4 h-4" />
                    How it Works
                  </button>
                  <button 
                    onClick={exportReport}
                    className={cn(
                    "flex-1 md:flex-none px-6 py-2.5 border font-bold text-sm rounded-xl transition-colors",
                    theme === 'dark' ? "bg-white/5 border-white/10 text-white hover:bg-white/10" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  )}>
                    Export Report
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-12 gap-6">
              {/* Left Column: Stats & Charts */}
              <div className="col-span-12 lg:col-span-8 space-y-6">
              
              {/* Stats Grid */}
              {currentTab === 'Home' && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Payments Checked', value: stats.total, icon: Activity, color: 'text-blue-400', bg: 'from-blue-500/10 to-blue-500/5', border: 'border-blue-500/20' },
                    { label: 'Suspicious Alerts', value: stats.flagged, icon: AlertTriangle, color: 'text-amber-400', bg: 'from-amber-500/10 to-amber-500/5', border: 'border-amber-500/20' },
                    { label: 'Blocked Scams', value: stats.blocked, icon: ShieldAlert, color: 'text-red-400', bg: 'from-red-500/10 to-red-500/5', border: 'border-red-500/20' },
                    { label: 'Money Saved', value: `₹${(stats.fraudVolume / 1000).toFixed(1)}k`, icon: TrendingUp, color: 'text-emerald-400', bg: 'from-emerald-500/10 to-emerald-500/5', border: 'border-emerald-500/20' },
                  ].map((stat, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className={cn(
                        "border p-5 rounded-2xl transition-all group relative overflow-hidden",
                        theme === 'dark' ? `bg-gradient-to-br ${stat.bg} ${stat.border} hover:border-white/20` : "bg-white border-slate-200 hover:border-slate-300 shadow-sm"
                      )}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className={cn("p-2 rounded-lg", theme === 'dark' ? "bg-white/5" : "bg-slate-100", stat.color)}>
                          <stat.icon className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">24h Change</span>
                      </div>
                      <div className={cn("text-2xl font-bold mb-1", theme === 'dark' ? "text-white" : "text-slate-900")}>{stat.value}</div>
                      <div className="text-xs text-slate-500 font-medium">{stat.label}</div>
                      
                      {/* Decorative background circle */}
                      <div className={cn("absolute -right-4 -bottom-4 w-16 h-16 rounded-full blur-2xl opacity-20", stat.color.replace('text', 'bg'))} />
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Main Chart Area */}
              {currentTab === 'Home' && (
                <div className={cn(
                  "border rounded-2xl p-6 transition-colors duration-300",
                  theme === 'dark' ? "bg-white/[0.03] border-white/10" : "bg-white border-slate-200 shadow-sm"
                )}>
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className={cn("font-bold text-lg", theme === 'dark' ? "text-white" : "text-slate-900")}>Safety Heartbeat</h3>
                      <p className="text-xs text-slate-500">This graph shows the risk level of recent payments. Higher peaks mean more danger.</p>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setChartMode('realtime')}
                        className={cn(
                          "px-3 py-1.5 text-[10px] font-bold rounded-md uppercase tracking-wider transition-all",
                          chartMode === 'realtime' 
                            ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20" 
                            : (theme === 'dark' ? "bg-white/5 text-slate-400 hover:bg-white/10" : "bg-slate-100 text-slate-600 hover:bg-slate-200")
                        )}
                      >
                        Real-time
                      </button>
                      <button 
                        onClick={() => setChartMode('historical')}
                        className={cn(
                        "px-3 py-1.5 text-[10px] font-bold rounded-md uppercase tracking-wider transition-all",
                        chartMode === 'historical'
                          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                          : (theme === 'dark' ? "bg-white/5 text-slate-400 hover:bg-white/10" : "bg-slate-100 text-slate-600 hover:bg-slate-200")
                      )}>
                        Historical
                      </button>
                    </div>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartMode === 'realtime' ? transactions.slice(0, 20).reverse() : transactions.slice().reverse()}>
                        <defs>
                          <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? "#ffffff05" : "#00000005"} vertical={false} />
                        <XAxis dataKey="id" hide />
                        <YAxis stroke={theme === 'dark' ? "#ffffff20" : "#00000020"} fontSize={10} tickFormatter={(v) => `${v}%`} />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: theme === 'dark' ? '#0f172a' : '#fff', 
                            border: `1px solid ${theme === 'dark' ? '#1e293b' : '#e2e8f0'}`, 
                            borderRadius: '8px', 
                            fontSize: '12px',
                            color: theme === 'dark' ? '#fff' : '#000'
                          }}
                          itemStyle={{ color: '#6366f1' }}
                        />
                        <Area type="monotone" dataKey="riskScore" stroke="#6366f1" fillOpacity={1} fill="url(#colorRisk)" strokeWidth={3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Transaction Feed */}
              <div className={cn(
                "border rounded-2xl overflow-hidden transition-colors duration-300",
                theme === 'dark' ? "bg-white/[0.03] border-white/10" : "bg-white border-slate-200 shadow-sm"
              )}>
                <div className={cn("p-6 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4", theme === 'dark' ? "border-white/5" : "border-slate-100")}>
                  <div>
                    <h3 className={cn("font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>
                      {currentTab === 'Alerts' ? 'Suspicious Alerts' : currentTab === 'History' ? 'Transaction History' : 'Recent Payments'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {currentTab === 'Alerts' ? 'Payments flagged by AI as potentially fraudulent.' : 'A full list of payments being checked for safety.'}
                    </p>
                  </div>
                  <div className="flex gap-3 w-full sm:w-auto">
                    <button 
                      onClick={manualRefresh}
                      className={cn(
                        "p-2 border rounded-lg transition-colors flex items-center gap-2",
                        theme === 'dark' ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                      )}
                      title="Manual Refresh"
                    >
                      <RefreshCw className="w-4 h-4 text-slate-400" />
                    </button>
                    <div className="relative flex-1 sm:flex-none">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input 
                        type="text" 
                        placeholder="Search UPI ID or Name..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={cn(
                          "border rounded-lg pl-9 pr-4 py-1.5 text-xs focus:outline-none focus:border-indigo-500/50 w-full sm:w-64 transition-colors",
                          theme === 'dark' ? "bg-white/5 border-white/10 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                        )}
                      />
                    </div>
                    <div className="relative group/filter">
                      <button className={cn(
                        "p-2 border rounded-lg transition-colors flex items-center gap-2",
                        theme === 'dark' ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                      )}>
                        <Filter className={cn("w-4 h-4", filterLevel !== 'all' ? "text-indigo-500" : "text-slate-400")} />
                        <span className="text-[10px] font-bold uppercase hidden sm:block">{filterLevel}</span>
                      </button>
                      <div className={cn(
                        "absolute right-0 top-full mt-2 w-40 rounded-xl border shadow-2xl z-[60] opacity-0 pointer-events-none group-hover/filter:opacity-100 group-hover/filter:pointer-events-auto transition-all transform origin-top-right scale-95 group-hover/filter:scale-100",
                        theme === 'dark' ? "bg-[#0f172a] border-white/10" : "bg-white border-slate-200"
                      )}>
                        <div className="p-2 space-y-1">
                          {(['all', 'low', 'medium', 'high', 'critical'] as const).map((level) => (
                            <button
                              key={level}
                              onClick={() => setFilterLevel(level)}
                              className={cn(
                                "w-full text-left px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors",
                                filterLevel === level 
                                  ? "bg-indigo-500/10 text-indigo-400" 
                                  : (theme === 'dark' ? "text-slate-400 hover:bg-white/5" : "text-slate-600 hover:bg-slate-50")
                              )}
                            >
                              {level}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={cn(
                        "text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b",
                        theme === 'dark' ? "border-white/5" : "border-slate-100 bg-slate-50/50"
                      )}>
                        <th className="px-6 py-4">Time</th>
                        <th className="px-6 py-4">Sender & Receiver UPI ID</th>
                        <th className="px-6 py-4">Amount</th>
                        <th className="px-6 py-4">Safety Level</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className={cn("divide-y", theme === 'dark' ? "divide-white/5" : "divide-slate-100")}>
                      <AnimatePresence initial={false}>
                        {transactions
                          .filter(t => {
                            const matchesSearch = t.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                               t.senderVPA.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                               t.receiverVPA.toLowerCase().includes(searchQuery.toLowerCase());
                            const matchesFilter = currentTab === 'Alerts' 
                              ? (t.riskLevel === 'high' || t.riskLevel === 'critical')
                              : (filterLevel === 'all' || t.riskLevel === filterLevel);
                            return matchesSearch && matchesFilter;
                          })
                          .map((txn) => (
                          <motion.tr 
                            key={txn.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            onClick={() => handleTxnClick(txn)}
                            className={cn(
                              "group cursor-pointer transition-colors relative",
                              theme === 'dark' ? "hover:bg-white/[0.02]" : "hover:bg-slate-50",
                              selectedTxn?.id === txn.id && (theme === 'dark' ? "bg-white/[0.04]" : "bg-slate-100")
                            )}
                          >
                            <td className="px-6 py-4">
                              <div className="font-mono text-xs text-slate-400 group-hover:text-indigo-400 transition-colors">{txn.id}</div>
                              <div className="text-[10px] text-slate-600 flex items-center gap-1 mt-1">
                                <Clock className="w-3 h-3" />
                                {new Date(txn.timestamp).toLocaleTimeString()}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className={cn("text-xs font-medium", theme === 'dark' ? "text-white" : "text-slate-900")}>{txn.senderVPA}</div>
                              <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-2">
                                <ArrowRight className="w-3 h-3" />
                                {txn.receiverVPA}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className={cn("text-xs font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>₹{txn.amount.toLocaleString()}</div>
                            </td>
                            <td className="px-6 py-4">
                              <RiskBadge level={txn.riskLevel} />
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                {txn.status === 'approved' && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                                {txn.status === 'flagged' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                                {txn.status === 'blocked' && <XCircle className="w-4 h-4 text-red-500" />}
                                <span className={cn(
                                  "text-[10px] font-bold uppercase tracking-wider",
                                  txn.status === 'approved' ? 'text-emerald-500' : 
                                  txn.status === 'flagged' ? 'text-amber-500' : 'text-red-500'
                                )}>
                                  {txn.status}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  title="View Details"
                                  className={cn(
                                    "p-2 rounded-lg transition-all opacity-0 group-hover:opacity-100",
                                    theme === 'dark' ? "hover:bg-white/10 text-slate-400" : "hover:bg-slate-200 text-slate-500"
                                  )}
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column: Analysis & Insights */}
            <div className="col-span-12 lg:col-span-4 space-y-6">
              
              {/* AI Analysis Panel */}
              <div className={cn(
                "border rounded-2xl p-6 sticky top-24 transition-colors duration-300 overflow-hidden",
                theme === 'dark' ? "bg-white/[0.03] border-white/10" : "bg-white border-slate-200 shadow-sm"
              )}>
                {/* Background glow */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full" />
                
                <div className="flex items-center justify-between mb-6 relative z-10">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-indigo-400 fill-indigo-400/20" />
                    <h3 className={cn("font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>AI Safety Check</h3>
                  </div>
                  {selectedTxn && (
                    <button 
                      onClick={() => setSelectedTxn(null)}
                      className="lg:hidden p-2 hover:bg-white/10 rounded-full"
                    >
                      <XCircle className="w-5 h-5 text-slate-400" />
                    </button>
                  )}
                </div>

                {selectedTxn ? (
                  <div className="space-y-6">
                    <div className={cn("p-4 rounded-xl border", theme === 'dark' ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200 shadow-inner")}>
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Payment Details</span>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => copyToClipboard(selectedTxn.senderVPA, "Sender UPI ID")}
                            className="p-1 hover:bg-white/10 rounded" title="Copy Sender ID"
                          >
                            <Download className="w-3 h-3 text-slate-500" />
                          </button>
                          <button className="p-1 hover:bg-white/10 rounded">
                            <MoreHorizontal className="w-3 h-3 text-slate-500" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> Location
                          </div>
                          <div className={cn("text-xs font-medium", theme === 'dark' ? "text-white" : "text-slate-900")}>{selectedTxn.location}</div>
                        </div>
                        <div className="space-y-1">
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Smartphone className="w-3 h-3" /> Phone ID
                          </div>
                          <div className={cn("text-xs font-mono truncate", theme === 'dark' ? "text-white" : "text-slate-900")}>{selectedTxn.deviceFingerprint}</div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Why is this flagged?</div>
                      <div className="flex flex-wrap gap-2">
                        {selectedTxn.flags.length > 0 ? (
                          selectedTxn.flags.map((flag, i) => (
                            <span key={i} className="px-2 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-md text-[10px] font-medium flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              {flag}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-600 italic flex items-center gap-2">
                            <CheckCircle className="w-3 h-3 text-emerald-500" />
                            No suspicious signs found
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">AI Explanation</div>
                        {isAnalyzing && <RefreshCw className="w-3 h-3 text-indigo-500 animate-spin" />}
                      </div>
                      <div className={cn(
                        "p-4 border rounded-xl min-h-[100px] relative overflow-hidden",
                        theme === 'dark' ? "bg-indigo-500/5 border-indigo-500/10" : "bg-indigo-50 border-indigo-100"
                      )}>
                        {isAnalyzing ? (
                          <div className="space-y-2">
                            <div className={cn("h-3 w-full rounded animate-pulse", theme === 'dark' ? "bg-white/5" : "bg-slate-200")} />
                            <div className={cn("h-3 w-3/4 rounded animate-pulse", theme === 'dark' ? "bg-white/5" : "bg-slate-200")} />
                            <div className={cn("h-3 w-1/2 rounded animate-pulse", theme === 'dark' ? "bg-white/5" : "bg-slate-200")} />
                          </div>
                        ) : aiAnalysis ? (
                          <div className={cn(
                            "text-xs leading-relaxed prose prose-xs",
                            theme === 'dark' ? "text-slate-300 prose-invert" : "text-slate-700"
                          )}>
                            <Markdown>{aiAnalysis}</Markdown>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 italic">Click on a payment to see why our AI thinks it's safe or risky.</div>
                        )}
                      </div>
                    </div>

                    <div className={cn("pt-4 border-t flex flex-col gap-3", theme === 'dark' ? "border-white/5" : "border-slate-100")}>
                      <div className="flex gap-3">
                        <button 
                          onClick={() => handleApprove(selectedTxn.id)}
                          className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Approve
                        </button>
                        <button 
                          onClick={() => handleBlock(selectedTxn.id)}
                          className={cn(
                          "flex-1 py-3 font-bold text-xs rounded-xl border transition-all flex items-center justify-center gap-2",
                          theme === 'dark' ? "bg-white/5 border-white/10 text-slate-400 hover:bg-red-500/10 hover:text-red-500" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-100"
                        )}>
                          <XCircle className="w-4 h-4" />
                          Block
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleFlag(selectedTxn.id)}
                          className={cn(
                            "flex-1 py-2 rounded-lg border text-[10px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2",
                            theme === 'dark' ? "bg-white/5 border-white/10 text-amber-400 hover:bg-amber-500/10" : "bg-amber-50 border-amber-100 text-amber-600 hover:bg-amber-100"
                          )}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          Flag Manually
                        </button>
                        <button 
                          onClick={() => addNotification("Sharing analysis report...")}
                          className={cn(
                            "p-2 rounded-lg border transition-all",
                            theme === 'dark' ? "bg-white/5 border-white/10 text-slate-400 hover:text-white" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          )}
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                    <div className={cn("w-16 h-16 rounded-full flex items-center justify-center", theme === 'dark' ? "bg-white/5" : "bg-slate-100")}>
                      <Info className={cn("w-8 h-8", theme === 'dark' ? "text-slate-700" : "text-slate-300")} />
                    </div>
                    <div>
                      <h4 className={cn("font-medium", theme === 'dark' ? "text-white" : "text-slate-900")}>No Payment Selected</h4>
                      <p className="text-xs text-slate-500 max-w-[200px] mx-auto mt-1">Click on any payment from the list to see our AI's safety report.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Network Trends */}
              <div className={cn(
                "border rounded-2xl p-6 transition-colors duration-300 relative overflow-hidden",
                theme === 'dark' ? "bg-white/[0.03] border-white/10" : "bg-white border-slate-200 shadow-sm"
              )}>
                <div className="absolute top-0 right-0 p-4">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-500 animate-pulse">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                    LIVE INSIGHTS
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-6">
                  <TrendingUp className="w-5 h-5 text-indigo-400" />
                  <h3 className={cn("font-bold", theme === 'dark' ? "text-white" : "text-slate-900")}>Scam Trends</h3>
                </div>
                
                <div className="space-y-4">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">What's happening now:</p>
                  {trends ? (
                    <div className={cn(
                      "text-xs leading-relaxed prose prose-xs",
                      theme === 'dark' ? "text-slate-400 prose-invert" : "text-slate-600"
                    )}>
                      <Markdown>{trends}</Markdown>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className={cn("h-3 w-full rounded animate-pulse", theme === 'dark' ? "bg-white/5" : "bg-slate-200")} />
                      <div className={cn("h-3 w-full rounded animate-pulse", theme === 'dark' ? "bg-white/5" : "bg-slate-200")} />
                      <div className={cn("h-3 w-full rounded animate-pulse", theme === 'dark' ? "bg-white/5" : "bg-slate-200")} />
                    </div>
                  )}
                  
                  <button 
                    onClick={fetchTrends}
                    className={cn(
                      "w-full py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg border transition-all",
                      theme === 'dark' ? "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    Refresh Insights
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </main>

      {/* Bottom Navigation (Mobile Friendly) */}
      <div className={cn(
        "fixed bottom-0 left-0 right-0 h-16 border-t backdrop-blur-xl z-50 flex items-center justify-around px-6 lg:hidden",
        theme === 'dark' ? "bg-black/80 border-white/5" : "bg-white/80 border-slate-200"
      )}>
        {[
          { icon: LayoutDashboard, label: 'Home', id: 'Home' },
          { icon: History, label: 'History', id: 'History' },
          { icon: Bell, label: 'Alerts', id: 'Alerts', badge: stats.flagged },
          { icon: Settings, label: 'Settings', id: 'Settings' },
        ].map((item, i) => (
          <button 
            key={i} 
            onClick={() => {
              setCurrentTab(item.id);
              if (item.id === 'Alerts') setFilterLevel('high');
              else if (item.id === 'Home') setFilterLevel('all');
              addNotification(`Switched to ${item.label} view.`);
            }}
            className={cn(
            "flex flex-col items-center gap-1 relative transition-all",
            currentTab === item.id ? "text-indigo-500 scale-110" : "text-slate-500 hover:text-slate-400"
          )}>
            <item.icon className="w-5 h-5" />
            {item.badge && item.badge > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center border-2 border-black">
                {item.badge}
              </span>
            )}
            <span className="text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </div>
      <footer className={cn("max-w-[1600px] mx-auto px-6 py-12 border-t mt-12", theme === 'dark' ? "border-white/5" : "border-slate-100")}>
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3 opacity-50">
            <Shield className="w-5 h-5 text-emerald-500" />
            <span className={cn("text-xs font-bold tracking-widest", theme === 'dark' ? "text-white" : "text-slate-900")}>TRINETRA AI SECURITY</span>
          </div>
          <div className="flex flex-wrap justify-center gap-8 text-[10px] font-bold text-slate-600 uppercase tracking-widest">
            {[
              'Documentation',
              'API Reference',
              'System Status',
              'Privacy Policy'
            ].map((link) => (
              <button 
                key={link}
                onClick={() => addNotification(`${link} is coming soon.`)}
                className="hover:text-emerald-500 transition-colors cursor-pointer"
              >
                {link}
              </button>
            ))}
          </div>
          <div className="text-[10px] font-mono text-slate-600">
            © 2026 TRINETRA AI LABS. ALL RIGHTS RESERVED.
          </div>
        </div>
      </footer>
    </div>
  );
}
