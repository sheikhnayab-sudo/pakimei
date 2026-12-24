import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Search as SearchIcon, AlertTriangle, CheckCircle2, ShieldAlert, Smartphone, ArrowLeft, Loader2, MapPin, Lock, UserPlus, Eye, Store } from 'lucide-react';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';
import { db } from '../firebase';
import { collection, query, where, getDocs, getDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { AnimatePresence } from 'motion/react';
import { formatWhatsAppNumber } from '../constants';
import { isSafeHttpsUrl, isVerifiedAdmin, maskImeiValue } from '../lib/security';
import RecoveryModal from './RecoveryModal';
import ShopAlertModal from './ShopAlertModal';

const formatDate = (dateValue: any) => {
  if (!dateValue) return 'N/A';
  try {
    let date: Date;
    if (dateValue && typeof dateValue.toDate === 'function') {
      date = dateValue.toDate();
    } else {
      date = new Date(dateValue);
    }
    if (isNaN(date.getTime())) return String(dateValue);
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  } catch {
    return String(dateValue);
  }
};

const formatShareDate = (dateValue: any): string => {
  if (!dateValue) return 'N/A';
  try {
    let date: Date;
    if (dateValue && typeof dateValue.toDate === 'function') {
      date = dateValue.toDate();
    } else if (dateValue instanceof Date) {
      date = dateValue;
    } else {
      date = new Date(dateValue);
    }
    if (isNaN(date.getTime())) return String(dateValue);

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    const rawHours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const period = rawHours >= 12 ? 'PM' : 'AM';
    const hours12 = rawHours % 12 === 0 ? 12 : rawHours % 12;

    return `${day} ${month} ${year}, ${hours12}:${minutes} ${period}`;
  } catch {
    return String(dateValue);
  }
};

const shareOnWhatsApp = (entry: any) => {
  const alertType = entry.reportType === 'lost' ? 'GUMSHUDA' : 'CHORI SHUDA';
  const phoneName = [entry.brand, entry.model].filter(Boolean).join(' ').trim() || 'Unknown';
  const maskedImei = maskImeiValue(entry.imei);
  const city = entry.city || 'N/A';
  const dateText = formatShareDate(entry.lossDateTime || entry.dateStolen);

  const message =
    `*${alertType} PHONE ALERT*\n` +
    `_PakIMEI Community Registry_\n\n` +
    `*Phone:* ${phoneName}\n` +
    `*IMEI:* ${maskedImei}\n` +
    `*City:* ${city}\n` +
    `*Waqiye ki Tareekh:* ${dateText}\n\n` +
    `Ye phone khareedne ya repair karne se pehle IMEI zaroor check karein:\n` +
    `https://pakimei.vercel.app\n\n` +
    `Maloomat ho to police ya CPLC ko ittila dein.\n` +
    `*Aage share karein, kisi ki madad ho sakti hai.*`;

  const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
};

const RestrictedResultCard: React.FC<{ result: any; onLogin: () => void; onShopAlert: () => void }> = ({ result, onLogin, onShopAlert }) => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const maskIMEI = (imei: string) => {
    if (!imei) return "●●●●●●●●●●●●●●●";
    const firstTwo = imei.substring(0, 2);
    const lastTwo = imei.substring(imei.length - 2);
    return `${firstTwo}●●●●●●●●●●●${lastTwo}`;
  };

  return (
    <div className="rounded-3xl border-2 border-pak-red bg-pak-red/10 p-2 shadow-2xl backdrop-blur-xl relative overflow-hidden">
      <div className="p-6 md:p-8">
        <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-8">
          <div className="flex items-center gap-4 text-pak-red">
            <ShieldAlert size={64} />
            <div>
              <h3 className="font-display text-3xl font-black uppercase italic tracking-tighter leading-none">🚨 ALERT — YEH PHONE REPORTED HAI!</h3>
              <p className="font-bold opacity-80 text-sm mt-1">This Device has been flagged in our database</p>
            </div>
          </div>
        </div>

        <div className="mb-6 p-5 bg-slate-950/70 rounded-2xl border border-red-500/20 flex items-center gap-4">
          <Lock className="text-red-400 shrink-0" size={28} />
          <p className="text-sm font-medium text-white/70 leading-relaxed">
            Privacy aur security ke tehat owner ki selfie, naam, CNIC, proof photo, aur phone number sirf owner aur verified admin ko nazar aate hain.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
          <div className="glass rounded-2xl p-7 border border-white/20">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-white/40">Device Info</span>
            <div className="mt-5 flex items-center gap-5">
              <div className="rounded-2xl bg-pak-teal/20 p-4 text-pak-teal border border-pak-teal/20">
                <Smartphone size={28} />
              </div>
              <div>
                <p className="text-2xl font-black text-white capitalize leading-none mb-2">{result.brand}</p>
                <p className="text-lg font-black text-white/20 blurred leading-none mb-2">Model Name Hidden</p>
                <div className="flex flex-col gap-1.5 mt-2 font-mono text-sm">
                  <p className="text-white/50 tracking-widest text-xs">
                    IMEI 1: <span className="font-bold text-red-400">{maskIMEI(result.imei)}</span>
                  </p>
                  {result.imei2 && result.imei2.trim() !== '' && (
                    <p className="text-white/50 tracking-widest text-xs">
                      IMEI 2: <span className="font-bold text-red-400">{maskIMEI(result.imei2)}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
            {result.proofType && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 block mb-2">📎 Proof Submitted:</span>
                <span className={`inline-block px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                  result.proofType === 'police_report' ? 'bg-pak-red/20 text-pak-red border-pak-red/30' :
                  result.proofType === 'box_image' ? 'bg-pak-teal/20 text-pak-teal border-pak-teal/30' :
                  'bg-pak-orange/20 text-pak-orange border-pak-orange/30'
                }`}>
                  {result.proofType === 'police_report' && "🚨 Police FIR Submitted"}
                  {result.proofType === 'box_image' && "📦 Mobile Box Proof"}
                  {result.proofType === 'purchase_slip' && "🧾 Purchase Slip Proof"}
                </span>
              </div>
            )}
          </div>

          <div className="glass rounded-2xl p-7 border border-white/20">
            <span className="text-xs font-black uppercase tracking-[0.2em] text-white/40">Reporting City</span>
            <div className="mt-5 flex items-center gap-5">
              <div className="rounded-2xl bg-pak-red/20 p-4 text-pak-red border border-pak-red/20">
                <MapPin size={28} />
              </div>
              <div>
                <p className="text-2xl font-black text-white leading-none mb-2">{result.city || 'City Hidden'}</p>
                <p className="text-lg font-black text-white/20 blurred leading-none mb-2">Location Blur Area</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <button
            onClick={onShopAlert}
            className="w-full flex items-center justify-center gap-2 bg-amber-400 text-slate-950 py-5 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-amber-300 transition-all shadow-xl"
          >
            <Store size={18} /> Ye phone meri dukaan par hai
          </button>

          <button
            onClick={() => shareOnWhatsApp(result)}
            className="w-full flex items-center justify-center gap-3 bg-[#25D366]/20 text-[#25D366] py-5 rounded-2xl font-black uppercase tracking-widest text-sm border border-[#25D366]/30 hover:bg-[#25D366]/30 transition-all shadow-xl"
          >
            💬 WhatsApp Pe Alert Share Karein
          </button>

          <Link
            to={`/contact?imei=${encodeURIComponent(String(result.imei || '').replace(/\D/g, '').slice(0, 15))}&reason=wrong-entry`}
            className="w-full flex items-center justify-center gap-2 bg-amber-500/15 text-amber-300 py-4 rounded-2xl font-bold uppercase tracking-widest text-xs border border-amber-400/30 hover:bg-amber-500/25 transition-all"
          >
            <AlertTriangle size={16} /> Report a wrong entry / Ghalat entry report karein
          </Link>
        </div>

        {/* Login Prompt Overlay */}
        <div className="mt-8 relative z-20">
          <div className="glass rounded-3xl border border-white/20 p-8 text-center shadow-2xl relative overflow-hidden bg-black/40 backdrop-blur-md">
            <div className="absolute inset-0 bg-pak-orange/5 pointer-events-none"></div>
            <Lock className="mx-auto text-pak-orange mb-4 shadow-orange-500/50 drop-shadow-lg" size={40} />
            <h4 className="text-xl font-black text-white uppercase tracking-tight mb-2">
              🔒 MAZEED DEVICE DETAILS KE LIYE LOGIN KAREIN
            </h4>
            <p className="text-white/60 mb-8 max-w-sm mx-auto font-medium text-sm">
              Owner ki zati maloomat (CNIC, address, phone, photos) login ke baad bhi sirf owner aur verified admin ko hi nazar aati hain.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                onClick={onLogin}
                className="w-full sm:w-auto px-10 py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                Log in with Google
              </button>
              <button
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto px-10 py-4 glass text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-white/10 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <UserPlus size={18} /> Account Banayein
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Search: React.FC = () => {
  const { t } = useLanguage();
  const { currentUser, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const [imei, setImei] = useState(queryParam);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [searched, setSearched] = useState(false);
  const [reportFakeId, setReportFakeId] = useState<string | null>(null);
  const [reportingFake, setReportingFake] = useState(false);
  const [isRecoveryModalOpen, setIsRecoveryModalOpen] = useState(false);
  const [isShopAlertOpen, setIsShopAlertOpen] = useState(false);
  const isAdminUser = isVerifiedAdmin(currentUser);
  const canViewPrivate = Boolean(currentUser && result && (currentUser.uid === result.userId || isAdminUser));

  const handleOpenShopAlert = () => {
    if (!currentUser) {
      toast('Pehle Google se login karein.');
      signInWithGoogle();
      return;
    }
    setIsShopAlertOpen(true);
  };

  useEffect(() => {
    if (queryParam) {
      handleSearch(queryParam);
    }
  }, [queryParam]);

  useEffect(() => {
    let active = true;
    const loadPrivateDetails = async () => {
      if (!result || !currentUser) return;
      if (currentUser.uid !== result.userId && !isAdminUser) return;
      if (result._privateLoaded) return;

      try {
        const privateSnap = await getDoc(doc(db, 'phonePrivate', result.id));
        if (!active || !privateSnap.exists()) return;
        const priv = privateSnap.data();
        setResult((prev: any) =>
          prev && prev.id === result.id ? { ...prev, ...priv, _privateLoaded: true } : prev
        );
      } catch (err) {
        console.warn('Unable to load private phone details:', err);
      }
    };
    loadPrivateDetails();
    return () => {
      active = false;
    };
  }, [result?.id, result?.userId, currentUser?.uid, isAdminUser]);

  const handleSearch = async (imeiToSearch: string) => {
    if (imeiToSearch.length < 14) return;
    setLoading(true);
    setSearched(true);
    try {
      // Search for any record with this IMEI on public safe collection
      const phonesPath = 'phones';
      const q = query(collection(db, phonesPath), where('imei', '==', imeiToSearch));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const foundDoc = querySnapshot.docs[0];
        const data = foundDoc.data();
        // Hide flagged entries from public search
        if (data.status === 'flagged') {
          setResult(null);
        } else {
          setResult({ ...data, id: foundDoc.id, _privateLoaded: false });
        }
      } else {
        setResult(null);
      }
    } catch (error: any) {
      if (error?.message?.includes('offline')) {
        toast.error(t('reg_error_offline'));
      } else {
        handleFirestoreError(error, OperationType.LIST, 'phones');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReportSubmit = async () => {
    if (!reportFakeId || !currentUser) return;

    try {
      setReportingFake(true);
      await addDoc(collection(db, 'reports'), {
        phoneId: reportFakeId,
        reporterId: currentUser.uid,
        reporterEmail: currentUser.email,
        createdAt: serverTimestamp(),
        reason: 'User flagged as fake/suspicious (Search Result)'
      });
      toast.success('Shukriya! Humari team is entry ko jald check karegi. 🚩');
      setReportFakeId(null);
    } catch (err) {
      console.error("Report Error:", err);
      toast.error('Report send nahi ho saki. Internet check karein.');
    } finally {
      setReportingFake(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link to="/" className="mb-8 flex items-center gap-2 text-sm font-bold text-white/50 hover:text-white transition-colors">
        <ArrowLeft size={18} /> {t('search_back')}
      </Link>

      <div className="mb-12">
        <h2 className="font-display text-5xl font-black text-white mb-8 uppercase tracking-tighter italic drop-shadow-lg">{t('search_result_title')}</h2>
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 flex items-center pl-5 pointer-events-none text-white/30">
            <SearchIcon size={24} />
          </div>
          <input
            type="text"
            maxLength={15}
            value={imei}
            onChange={(e) => setImei(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(imei)}
            placeholder={t('search_placeholder')}
            className="glass-input block w-full rounded-2xl py-7 pl-14 pr-44 text-2xl font-bold placeholder:text-white/20"
          />
          <button
            onClick={() => handleSearch(imei)}
            className="btn-glass-primary absolute right-3 top-3 bottom-3 rounded-xl px-10 font-black text-white text-xs uppercase tracking-widest"
          >
            {t('nav_search')}
          </button>
        </div>
      </div>

      <motion.div
        key={imei + searched}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="min-h-[400px]"
      >
        <AnimatePresence>
          {reportFakeId && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setReportFakeId(null)}
                className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-sm glass p-8 text-center z-10"
              >
                <div className="mb-6 flex justify-center">
                  <div className="rounded-full bg-pak-orange/10 p-5 text-pak-orange border border-pak-orange/20">
                    <AlertTriangle size={40} />
                  </div>
                </div>
                
                <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">🚩 Report Fake Entry?</h3>
                <p className="text-white/60 mb-8 leading-relaxed">
                  Kya aap ko lagta hai ke yeh entry galat ya fake hai? Humari admin team isay check karegi.
                </p>

                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleReportSubmit}
                    disabled={reportingFake}
                    className="w-full bg-pak-orange text-white py-4 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 hover:bg-pak-orange/80 transition-colors"
                  >
                    {reportingFake ? <Loader2 className="animate-spin" size={18} /> : null}
                    Haan, Report Karein
                  </button>
                  <button
                    onClick={() => setReportFakeId(null)}
                    disabled={reportingFake}
                    className="w-full py-4 rounded-xl font-bold uppercase tracking-widest text-sm text-white/40 hover:text-white transition-colors"
                  >
                    Nahi, Wapas Jao
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="space-y-6">
            <div className="h-64 w-full animate-pulse rounded-3xl glass" />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="h-32 w-full animate-pulse rounded-2xl glass" />
              <div className="h-32 w-full animate-pulse rounded-2xl glass" />
            </div>
            <div className="flex flex-col items-center justify-center py-10 gap-4">
              <Loader2 className="animate-spin text-pak-teal" size={40} />
              <p className="text-white/40 font-black tracking-widest uppercase text-xs animate-pulse">{t('search_scanning')}</p>
            </div>
          </div>
        ) : searched ? (
          result ? (
            currentUser ? (
              <div className={`rounded-3xl border-2 p-8 shadow-2xl backdrop-blur-xl ${
                result.status === 'verified' 
                  ? 'border-pak-red bg-pak-red/10 shadow-pak-red/20' 
                  : 'border-pak-teal bg-pak-teal/10 shadow-pak-teal/20'
              }`}>
                <div className="flex flex-col md:flex-row items-start justify-between gap-6">
                  <div className={`flex items-center gap-4 ${result.status === 'verified' ? 'text-pak-red' : 'text-pak-teal'}`}>
                    <ShieldAlert size={64} />
                    <div>
                      <h3 className="font-display text-3xl font-black uppercase italic tracking-tighter leading-none">{t('search_status_stolen')}</h3>
                      <p className="font-bold opacity-80 text-sm mt-1">
                        {t('search_reported_on')} {formatDate(result.lossDateTime || result.dateStolen)}
                      </p>
                    </div>
                  </div>
                  <div className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-widest border ${
                    result.status === 'verified' 
                      ? 'bg-pak-red text-white border-pak-red' 
                      : 'bg-transparent text-pak-teal border-pak-teal/30'
                  }`}>
                    {result.status.toUpperCase()} STATUS
                  </div>
                </div>

                {/* Profile Section — Owner & Admin Only */}
                {canViewPrivate && isSafeHttpsUrl(result.selfieImageUrl) ? (
                  <div className="mt-8 p-6 bg-slate-950/70 rounded-2xl border border-white/10 flex flex-col md:flex-row items-center gap-6 shadow-xl animate-fade-in">
                    <div 
                      className="relative cursor-pointer group/selfie flex-shrink-0 animate-scale-up"
                      onClick={() => window.open(result.selfieImageUrl, '_blank', 'noopener,noreferrer')}
                      title="View full-size photo"
                    >
                      <img
                        src={result.selfieImageUrl + '?w=400&q=auto&f=auto'}
                        loading="lazy"
                        alt="Owner"
                        className="w-48 h-48 rounded-2xl object-cover border-4 border-pak-teal/60 shadow-2xl transition-transform duration-300 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/45 rounded-2xl flex items-center justify-center opacity-0 group-hover/selfie:opacity-100 transition-opacity duration-200">
                        <Eye size={32} className="text-white" />
                      </div>
                      <div className="absolute -bottom-2 -right-2 bg-teal-500 text-slate-950 p-1.5 rounded-full shadow-lg border-2 border-slate-950 flex items-center justify-center w-8 h-8">
                        <Eye size={16} className="stroke-[3]" />
                      </div>
                    </div>
                    <div className="flex-1 text-center md:text-left">
                      <span className="text-xs font-black uppercase tracking-widest text-teal-400 bg-teal-400/10 border border-teal-400/20 px-3 py-1 rounded inline-block mb-3 animate-pulse">
                        👤 COMPLAINANT PHOTO / MUDDAI KI TASVEER
                      </span>
                      <h4 className="font-display font-black text-white text-3xl leading-snug">
                        {result.ownerName || 'Owner'}
                      </h4>
                      <div className="text-sm text-white/60 uppercase tracking-widest mt-2 flex items-center justify-center md:justify-start gap-1">
                        📍 {result.city || result.lossLocation}
                      </div>
                      <div className="text-xs text-white/50 uppercase tracking-widest mt-1.5">
                        🕐 Registered On: {formatDate(result.createdAt)}
                      </div>
                    </div>
                  </div>
                ) : !canViewPrivate ? (
                  <div className="mt-8 p-5 bg-slate-950/60 rounded-2xl border border-white/10 flex items-center gap-3 text-white/70 text-sm">
                    <Lock size={20} className="text-pak-teal shrink-0" />
                    <span>Owner ka naam, CNIC, address, phone number, selfie aur proof photo privacy ke tehat sirf owner aur verified admin dekh sakte hain.</span>
                  </div>
                ) : null}

                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="glass rounded-2xl p-7 border border-white/20">
                    <span className="text-xs font-black uppercase tracking-[0.2em] text-white/40">{t('search_device_info')}</span>
                    <div className="mt-5 flex items-center gap-5">
                      <div className="rounded-2xl bg-pak-teal/20 p-4 text-pak-teal border border-pak-teal/20 shadow-lg shadow-pak-teal/10">
                        <Smartphone size={28} />
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white capitalize leading-none mb-2">{result.brand} {result.model}</p>
                        <div className="flex flex-col gap-1.5 mt-2 font-mono text-sm">
                          <p className="text-white/70 tracking-widest text-xs">
                            IMEI 1: <span className="font-bold text-teal-400">{result.imei}</span>
                          </p>
                          {result.imei2 && result.imei2.trim() !== '' && (
                            <p className="text-white/70 tracking-widest text-xs">
                              IMEI 2: <span className="font-bold text-teal-400">{result.imei2}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {result.proofType && (
                      <div className="mt-5 pt-5 border-t border-white/10">
                        <span className="text-xs font-black uppercase tracking-[0.2em] text-white/40 block mb-3">📎 Uploaded Proof:</span>
                        <div className="flex flex-wrap items-center gap-4">
                          <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border ${
                            result.proofType === 'police_report' ? 'bg-pak-red/20 text-pak-red border-pak-red/30' :
                            result.proofType === 'box_image' ? 'bg-pak-teal/20 text-pak-teal border-pak-teal/30' :
                            'bg-pak-orange/20 text-pak-orange border-pak-orange/30'
                          }`}>
                            {result.proofType === 'police_report' && "🚨 Police FIR Copy"}
                            {result.proofType === 'box_image' && "📦 Mobile Box Photo"}
                            {result.proofType === 'purchase_slip' && "🧾 Purchase Slip"}
                          </span>
                          
                          {canViewPrivate && isSafeHttpsUrl(result.proofImageUrl) ? (
                            <div className="flex flex-col gap-3">
                              <img 
                                src={result.proofImageUrl + '?w=400&q=auto&f=auto'} 
                                alt="Proof"
                                loading="lazy"
                                style={{
                                  width: 120,
                                  height: 120,
                                  objectFit: 'cover',
                                  borderRadius: 8
                                }}
                                className="border border-white/10 shadow-xl"
                              />
                              <a 
                                href={result.proofImageUrl} 
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                style={{
                                  background: 'rgba(46,196,182,0.15)',
                                  border: '1px solid rgba(46,196,182,0.4)',
                                  color: '#2ec4b6',
                                  padding: '0.5rem 1.2rem',
                                  borderRadius: 10,
                                  fontSize: '0.75rem',
                                  fontWeight: '900',
                                  textDecoration: 'none',
                                  textAlign: 'center'
                                }}
                                className="hover:bg-pak-teal/25 transition-all text-center uppercase tracking-widest"
                              >
                                📥 Proof Download Karein
                              </a>
                            </div>
                          ) : canViewPrivate ? (
                            <div className="text-white/40 text-xs font-black uppercase tracking-widest italic">
                              📎 Koi proof image available nahi
                            </div>
                          ) : (
                            <div className="text-white/40 text-xs font-bold italic">
                              🔒 Proof photo sirf owner aur admin ke liye
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="glass rounded-2xl p-7 border border-white/20">
                    <span className="text-xs font-black uppercase tracking-[0.2em] text-white/40">{t('search_last_location')}</span>
                    <div className="mt-5 flex items-center gap-5">
                      <div className="rounded-2xl bg-pak-red/20 p-4 text-pak-red border border-pak-red/20 shadow-lg shadow-pak-red/10">
                        <MapPin size={28} />
                      </div>
                      <div>
                        <p className="text-2xl font-black text-white leading-none mb-2">{result.lossLocation || result.location}</p>
                        <p className="text-xs text-white/50 uppercase font-black tracking-widest">Report Ref: {result.imei.slice(-6)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-4">
                  {canViewPrivate && result.whatsappNumber && (
                    <a 
                      href={`https://wa.me/${formatWhatsAppNumber(result.whatsappNumber)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-3 bg-[#25D366] text-white py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-[#25D366]/20"
                    >
                      Contact via WhatsApp
                    </a>
                  )}
                  <button
                    onClick={() => shareOnWhatsApp(result)}
                    className="flex-1 flex items-center justify-center gap-3 glass text-[#25D366] py-4 rounded-2xl font-black uppercase tracking-widest text-sm border border-[#25D366]/30 hover:bg-[#25D366]/10 transition-all"
                  >
                    💬 WhatsApp Share
                  </button>
                </div>

                <button
                  onClick={handleOpenShopAlert}
                  className="mt-4 w-full flex items-center justify-center gap-2 bg-amber-400 text-slate-950 py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-amber-300 transition-all shadow-lg"
                >
                  <Store size={18} /> Ye phone meri dukaan par hai
                </button>

                {currentUser && currentUser.uid !== result.userId && (
                  <button
                    onClick={() => setReportFakeId(result.id)}
                    className="mt-4 w-full flex items-center justify-center gap-2 bg-pak-orange/20 text-pak-orange py-4 rounded-2xl font-black uppercase tracking-widest text-sm border border-pak-orange/30 hover:bg-pak-orange/30 transition-all"
                  >
                    🚩 Report Fake Entry
                  </button>
                )}

                <Link
                  to={`/contact?imei=${encodeURIComponent(String(result.imei || imei).replace(/\D/g, '').slice(0, 15))}&reason=wrong-entry`}
                  className="mt-4 w-full flex items-center justify-center gap-2 bg-amber-500/15 text-amber-300 py-4 rounded-2xl font-bold uppercase tracking-widest text-xs border border-amber-400/30 hover:bg-amber-500/25 transition-all"
                >
                  <AlertTriangle size={16} /> Report a wrong entry / Ghalat entry report karein
                </Link>

                {currentUser && currentUser.uid === result.userId && result.status !== 'recovered' && (
                  <button
                    onClick={() => setIsRecoveryModalOpen(true)}
                    className="mt-4 w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-black uppercase tracking-widest text-sm transition-all hover:bg-pak-teal/20"
                    style={{
                      background: 'rgba(46, 196, 182, 0.15)',
                      border: '1.5px solid rgba(46, 196, 182, 0.5)',
                      color: '#2ec4b6',
                    }}
                  >
                    ✅ Mujhe Mera Phone Mil Gaya!
                  </button>
                )}

                <div className="mt-8 rounded-2xl bg-white/5 p-8 text-base leading-relaxed text-white/70 border border-white/10 backdrop-blur-md">
                  <div className="flex items-start gap-4">
                    <AlertTriangle className="flex-shrink-0 text-pak-red drop-shadow-lg" size={28} />
                    <p className="font-semibold italic">
                      {t('search_warning_tech')}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <RestrictedResultCard result={result} onLogin={signInWithGoogle} onShopAlert={handleOpenShopAlert} />
            )
          ) : (
            <div className="glass rounded-3xl border-2 border-pak-teal bg-pak-teal/10 p-10 shadow-2xl shadow-pak-teal/20 overflow-hidden relative">
               {/* Background pattern */}
              <div className="absolute top-0 right-0 p-8 opacity-10 blur-sm">
                <CheckCircle2 size={300} />
              </div>
              
              <div className="flex items-center gap-6 text-pak-teal relative z-10 drop-shadow-lg">
                <CheckCircle2 size={80} />
                <div>
                  <h3 className="font-display text-4xl font-black uppercase italic tracking-tighter leading-none">{t('search_status_clear')}</h3>
                  <p className="font-bold text-pak-teal/90 text-lg mt-2">{t('search_clear_msg')}</p>
                </div>
              </div>
              
              <div className="mt-12 flex flex-col items-center gap-8 py-16 text-center relative z-10">
                <div className="relative">
                  <div className="absolute inset-0 bg-pak-teal/30 blur-[100px] rounded-full"></div>
                  <div className="rounded-full glass border-4 border-white/20 p-10 text-pak-teal relative shadow-2xl">
                    <Smartphone size={80} />
                  </div>
                </div>
                <div className="max-w-md">
                   <p className="text-white/40 text-sm font-black uppercase tracking-widest mb-3">PakIMEI Community Registry Search</p>
                   <p className="text-white text-3xl font-mono tracking-widest font-black italic drop-shadow-xl">{imei}</p>
                   <div className="mt-8 flex items-center justify-center gap-3 text-pak-teal text-sm font-black bg-pak-teal/20 px-8 py-3 rounded-full border border-pak-teal/30 shadow-lg shadow-pak-teal/10">
                     <ShieldAlert size={18} /> NO REPORT FOUND ON PAKIMEI
                   </div>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Smartphone size={80} className="text-white/5 mb-6" />
            <p className="text-pak-muted font-bold uppercase tracking-[0.2em] text-xs max-w-xs">{t('search_empty_msg')}</p>
          </div>
        )}
      </motion.div>

      {result && (
        <>
          <RecoveryModal 
            isOpen={isRecoveryModalOpen}
            onClose={() => setIsRecoveryModalOpen(false)}
            entry={result}
          />
          <ShopAlertModal
            isOpen={isShopAlertOpen}
            onClose={() => setIsShopAlertOpen(false)}
            reportId={result.id}
            imei={String(result.imei || '').replace(/\D/g, '').slice(0, 15)}
            onRequireLogin={signInWithGoogle}
          />
        </>
      )}
    </div>
  );
};

export default Search;
