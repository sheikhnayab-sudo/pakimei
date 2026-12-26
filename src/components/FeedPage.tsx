import React, { useState, useEffect, useRef, memo, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  Smartphone, MapPin, Calendar, Clock, Lock, 
  MessageCircle, Phone, Loader2, AlertTriangle, ChevronDown,
  Trash2, X, Eye, ShieldAlert, CheckCircle2, Pencil, Share2, Flag
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { db } from '../firebase';
import { 
  collection, query, where, limit, onSnapshot, getDocs, getCountFromServer,
  QueryDocumentSnapshot, DocumentData, doc, addDoc, serverTimestamp, writeBatch
} from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { isSafeHttpsUrl, isVerifiedAdmin } from '../lib/security';
import RecoveryModal from './RecoveryModal';

import { formatWhatsAppNumber } from '../constants';

// Cache for phones to show instantly on navigation
const phonesCache = {
  data: [] as Report[],
  lastDoc: null as QueryDocumentSnapshot<DocumentData> | null
};

interface Report {
  id: string;
  ownerName: string;
  brand: string;
  model: string;
  color: string;
  imei: string;
  lossDateTime: string;
  lossLocation: string;
  reportType: 'stolen' | 'lost';
  status: string;
  createdAt: any;
  contactNumber: string;
  whatsappNumber: string;
  city: string;
  userId: string;
  updatedAt?: any;
  proofType?: 'police_report' | 'box_image' | 'purchase_slip';
  proofImageUrl?: string;
  selfieImageUrl?: string;
}

const SkeletonCard: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <div
    className={`flex flex-col overflow-hidden rounded-2xl border p-6 animate-pulse ${
      isDark
        ? 'border-[#3f3f63] bg-[#141428] shadow-xl shadow-black/40'
        : 'border-[#cbd5e1] bg-[#ffffff] shadow-lg shadow-slate-900/10'
    }`}
  >
    <div className="flex justify-between items-center mb-5">
      <div className={`h-7 w-24 rounded-lg ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
      <div className={`h-5 w-20 rounded-md ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
    </div>
    <div className={`h-7 w-48 rounded-lg mb-4 ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
    <div className={`h-11 w-full rounded-xl mb-5 ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
    <div className={`space-y-3 border-t pt-4 ${isDark ? 'border-[#2e2e52]' : 'border-[#e2e8f0]'}`}>
      <div className={`h-5 w-3/4 rounded ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
      <div className={`h-5 w-2/3 rounded ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
      <div className={`h-5 w-1/2 rounded ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
    </div>
    <div className={`mt-6 h-12 w-full rounded-xl ${isDark ? 'bg-[#2a2a4a]' : 'bg-[#e2e8f0]'}`} />
  </div>
);

const PhoneCard = memo(({ 
  report, 
  idx, 
  currentUser, 
  t, 
  signInWithGoogle, 
  onEdit, 
  onDelete, 
  onReportFake, 
  onRecovery,
  onShare,
  maskIMEI,
  maskText,
  formatDate,
  getTimeAgo,
  isDark
}: any) => {
  const isStolen = report.reportType === 'stolen';
  const cardSurface = isDark
    ? 'bg-[#141428] border-[#3f3f63] text-[#f8fafc] shadow-xl shadow-black/40'
    : 'bg-[#ffffff] border-[#cbd5e1] text-[#0f172a] shadow-lg shadow-slate-900/10';
  const dividerClass = isDark ? 'border-[#2e2e52]' : 'border-[#e2e8f0]';
  const insetBoxClass = isDark
    ? 'bg-[#1e1e3a] border-[#3f3f63]'
    : 'bg-[#f1f5f9] border-[#cbd5e1]';
  const primaryText = isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]';
  const secondaryText = isDark ? 'text-[#cbd5e1]' : 'text-[#334155]';
  const accentTealText = isDark ? 'text-[#5eead4]' : 'text-[#0f766e]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (idx % 20) * 0.05 }}
      className={`flex flex-col overflow-hidden rounded-2xl border transition-shadow duration-200 hover:shadow-2xl ${cardSurface}`}
    >
      {/* 1. STATUS BADGE */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 ${dividerClass} ${
          isStolen
            ? isDark ? 'bg-[#2a1220]' : 'bg-[#fef2f2]'
            : isDark ? 'bg-[#10292d]' : 'bg-[#f0fdfa]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-sm font-extrabold uppercase tracking-wide text-[#ffffff] ${
              isStolen ? 'bg-[#dc2626]' : 'bg-[#0f766e]'
            }`}
          >
            {isStolen ? <ShieldAlert size={15} /> : <AlertTriangle size={15} />}
            {isStolen ? 'STOLEN' : 'LOST'}
          </span>
          {report.updatedAt && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#1d4ed8] px-2.5 py-1 text-sm font-bold text-[#ffffff]">
              <Pencil size={13} />
              Updated
            </span>
          )}
        </div>
        <span className={`inline-flex items-center gap-1.5 text-[15px] font-medium ${secondaryText}`}>
          <Clock size={15} className="shrink-0" />
          {getTimeAgo(report.createdAt)}
        </span>
      </div>

      {/* CARD BODY */}
      <div className="flex flex-1 flex-col gap-5 p-5 sm:p-6">
        {/* 2. MODEL */}
        <div>
          <h3 className={`font-display text-2xl font-extrabold uppercase tracking-tight leading-tight ${primaryText}`}>
            {report.brand} {report.model}
          </h3>
        </div>

        {/* 3. IMEI */}
        <div className="flex flex-col gap-2.5">
          <div className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 font-mono text-[15px] ${insetBoxClass}`}>
            <Lock size={16} className={`shrink-0 ${isDark ? 'text-[#fbbf24]' : 'text-[#b45309]'}`} />
            <span className={secondaryText}>
              IMEI 1:{' '}
              <strong className={`font-bold tracking-wide ${primaryText}`}>
                {currentUser ? report.imei : maskIMEI(report.imei)}
              </strong>
            </span>
          </div>
          {report.imei2 && report.imei2.trim() !== '' && (
            <div className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 font-mono text-[15px] ${insetBoxClass}`}>
              <Lock size={16} className={`shrink-0 ${isDark ? 'text-[#fbbf24]' : 'text-[#b45309]'}`} />
              <span className={secondaryText}>
                IMEI 2:{' '}
                <strong className={`font-bold tracking-wide ${primaryText}`}>
                  {currentUser ? report.imei2 : maskIMEI(report.imei2)}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* 4. DATE AND LOCATION */}
        <div className={`space-y-3 border-t pt-4 text-[15px] leading-snug ${dividerClass}`}>
          <div className="flex items-start justify-between gap-3">
            <span className={`inline-flex shrink-0 items-center gap-1.5 font-semibold ${secondaryText}`}>
              <Calendar size={16} className="shrink-0" />
              Loss Date
            </span>
            <span className={`font-mono font-bold text-right ${primaryText}`}>
              {formatDate(report.lossDateTime)}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <span className={`inline-flex shrink-0 items-center gap-1.5 font-semibold ${secondaryText}`}>
              <MapPin size={16} className="shrink-0" />
              City
            </span>
            <span className={`font-bold text-right ${primaryText}`}>
              {report.city}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <span className={`inline-flex shrink-0 items-center gap-1.5 font-semibold ${secondaryText}`}>
              <MapPin size={16} className="shrink-0" />
              Last Location
            </span>
            <span className={`font-bold text-right break-words max-w-[60%] ${primaryText}`} title={report.lossLocation}>
              {report.lossLocation}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <span className={`font-semibold shrink-0 ${secondaryText}`}>
              Reported From
            </span>
            <span className={`font-bold text-right break-words max-w-[60%] ${primaryText}`}>
              {report.ownerName ? `${report.ownerName} (${report.city})` : report.city}
            </span>
          </div>
        </div>

        {/* 5. EVIDENCE (Owner Selfie + Proof Document — exact same visibility rules) */}
        {(isSafeHttpsUrl(report.selfieImageUrl) || report.proofType) && (
          <div className={`space-y-3 rounded-xl border p-4 ${insetBoxClass}`}>
            <div className={`text-[15px] font-bold uppercase tracking-wide ${primaryText}`}>
              Evidence
            </div>

            {isSafeHttpsUrl(report.selfieImageUrl) && (
              <div className={`flex items-center gap-3.5 border-b pb-3 ${dividerClass}`}>
                <button
                  type="button"
                  className="relative shrink-0 cursor-pointer rounded-full focus:outline-none focus:ring-2 focus:ring-[#0f766e]"
                  onClick={() => window.open(report.selfieImageUrl, '_blank', 'noopener,noreferrer')}
                  title="View full-size selfie"
                >
                  <img
                    src={report.selfieImageUrl + '?w=150&q=auto&f=auto'}
                    loading="lazy"
                    alt="Owner"
                    className={`h-14 w-14 rounded-full object-cover border-2 ${
                      isDark ? 'border-[#5eead4]' : 'border-[#0f766e]'
                    }`}
                  />
                  <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0f766e] text-[#ffffff]">
                    <Eye size={11} />
                  </span>
                </button>
                <div className="min-w-0 flex-1">
                  <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-bold ${
                    isDark ? 'bg-[#10292d] text-[#5eead4]' : 'bg-[#ccfbf1] text-[#115e59]'
                  }`}>
                    Owner Entry
                  </span>
                  <div className={`mt-1 truncate text-[15px] font-bold ${primaryText}`}>
                    {report.ownerName || 'Private'}
                  </div>
                  <div className={`text-[15px] ${secondaryText}`}>
                    {report.city}
                  </div>
                </div>
              </div>
            )}

            {report.proofType && (
              <div className="space-y-3">
                <div>
                  <span
                    className={`inline-flex items-center rounded-lg px-3 py-1 text-sm font-bold text-[#ffffff] ${
                      report.proofType === 'police_report'
                        ? 'bg-[#dc2626]'
                        : report.proofType === 'box_image'
                          ? 'bg-[#0f766e]'
                          : 'bg-[#b45309]'
                    }`}
                  >
                    {report.proofType === 'police_report' && 'Police FIR'}
                    {report.proofType === 'box_image' && 'Mobile Box'}
                    {report.proofType === 'purchase_slip' && 'Purchase Slip'}
                  </span>
                </div>

                {isSafeHttpsUrl(report.proofImageUrl) ? (
                  <div className={`flex items-center gap-3 rounded-xl border p-2.5 ${
                    isDark ? 'border-[#3f3f63] bg-[#141428]' : 'border-[#cbd5e1] bg-[#ffffff]'
                  }`}>
                    <img
                      src={report.proofImageUrl + '?w=150&q=auto&f=auto'}
                      alt="Proof Preview"
                      loading="lazy"
                      className={`h-12 w-12 shrink-0 cursor-pointer rounded-lg border object-cover ${dividerClass}`}
                      onClick={() => window.open(report.proofImageUrl, '_blank', 'noopener,noreferrer')}
                    />
                    <div className="min-w-0 flex-1">
                      <a
                        href={report.proofImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 text-[15px] font-bold underline underline-offset-2 ${accentTealText}`}
                      >
                        <Eye size={16} />
                        View Document
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className={`flex items-center gap-2 text-[15px] font-medium ${secondaryText}`}>
                    <Lock size={15} className="shrink-0" />
                    Proof image sirf owner aur admin ke liye
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. BUTTONS */}
        <div className={`mt-auto flex flex-col gap-2.5 border-t pt-5 ${dividerClass}`}>
          <button
            type="button"
            onClick={() => onShare(report)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-[15px] font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#166534]"
          >
            <Share2 size={17} />
            WhatsApp Pe Share
          </button>

          {currentUser ? (
            report.whatsappNumber || report.contactNumber ? (
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/${formatWhatsAppNumber(report.whatsappNumber)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#15803d] px-3 py-3 text-[15px] font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#166534]"
                >
                  <MessageCircle size={17} />
                  WhatsApp
                </a>
                <a
                  href={`tel:${report.contactNumber}`}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-3 py-3 text-[15px] font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#115e59]"
                >
                  <Phone size={17} />
                  Contact
                </a>
              </div>
            ) : (
              <div className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-center text-[15px] font-medium ${insetBoxClass} ${secondaryText}`}>
                <Lock size={15} className="shrink-0" />
                Owner contact sirf owner aur admin ke liye
              </div>
            )
          ) : (
            <div className={`space-y-2.5 rounded-xl border p-3.5 text-center ${insetBoxClass}`}>
              <p className={`text-[15px] font-semibold leading-snug ${primaryText}`}>
                {t('feed_login_prompt')}
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-4 py-3 text-[15px] font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#115e59]"
              >
                <Lock size={16} />
                Unlock with Google
              </button>
            </div>
          )}

          {currentUser && (
            currentUser.uid === report.userId ? (
              <div className="flex flex-col gap-2.5 pt-1">
                {report.status !== 'recovered' && (
                  <button
                    type="button"
                    onClick={() => onEdit(report)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-3 text-[15px] font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#1e40af]"
                  >
                    <Pencil size={16} />
                    Entry Edit Karein
                  </button>
                )}

                {report.status !== 'recovered' && (
                  <button
                    type="button"
                    onClick={() => onRecovery(report)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-4 py-3 text-[15px] font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#115e59]"
                  >
                    <CheckCircle2 size={17} />
                    Mujhe Mera Phone Mil Gaya!
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onDelete(report.id)}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-[15px] font-bold transition-colors ${
                    isDark
                      ? 'border-[#f87171] bg-transparent text-[#fca5a5] hover:bg-[#450a0a]'
                      : 'border-[#dc2626] bg-[#ffffff] text-[#b91c1c] hover:bg-[#fef2f2]'
                  }`}
                >
                  <Trash2 size={17} />
                  Apni Entry Delete Karein
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onReportFake(report.id)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b45309] px-4 py-3 text-[15px] font-bold text-[#ffffff] shadow-sm transition-colors hover:bg-[#92400e]"
              >
                <Flag size={16} />
                Report Fake Entry
              </button>
            )
          )}
        </div>
      </div>
    </motion.div>
  );
});

const FeedPage: React.FC = () => {
  const { t } = useLanguage();
  const { currentUser, signInWithGoogle } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [phones, setPhones] = useState<Report[]>(phonesCache.data);
  const [totalPhones, setTotalPhones] = useState(0);
  const [recoveredPhones, setRecoveredPhones] = useState(0);
  const [loading, setLoading] = useState(phonesCache.data.length === 0);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [reportFakeId, setReportFakeId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reportingFake, setReportingFake] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Report | null>(null);
  const [editForm, setEditForm] = useState({
    model: '',
    color: '',
    lossLocation: '',
    description: '',
    contactNumber: '',
    whatsappNumber: ''
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [recoveryEntry, setRecoveryEntry] = useState<Report | null>(null);
  const isRefreshing = useRef(false);

  const handleEdit = (report: Report) => {
    setEditingEntry(report);
    setEditForm({
      model: report.model || '',
      color: report.color || '',
      lossLocation: report.lossLocation || '',
      description: (report as any).description || '',
      contactNumber: report.contactNumber || '',
      whatsappNumber: report.whatsappNumber || ''
    });
  };

  const handleSaveEdit = async () => {
    if (!editingEntry) return;
    try {
      setSavingEdit(true);
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.update(doc(db, 'phones', editingEntry.id), {
        model: editForm.model.slice(0, 100),
        color: editForm.color.slice(0, 50),
        lossLocation: editForm.lossLocation.slice(0, 200),
        description: editForm.description.slice(0, 2000),
        updatedAt: now
      });

      batch.update(doc(db, 'phonePrivate', editingEntry.id), {
        contactNumber: editForm.contactNumber.slice(0, 25),
        whatsappNumber: editForm.whatsappNumber.slice(0, 25),
        updatedAt: now
      });

      await batch.commit();
      toast.success('Entry update ho gayi! ✅');
      setPhones(prev => prev.map(p => p.id === editingEntry.id ? { ...p, ...editForm, updatedAt: { seconds: Date.now()/1000 } } : p));
      setEditingEntry(null);
    } catch (err) {
      console.error("Update Error:", err);
      toast.error('Update nahi hua. Dobara try karein.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    
    try {
      setDeleting(true);
      const batch = writeBatch(db);
      batch.delete(doc(db, 'phones', deleteId));
      batch.delete(doc(db, 'phonePrivate', deleteId));
      await batch.commit();
      toast.success('Entry successfully delete ho gayi ✅');
      setPhones(prev => prev.filter(r => r.id !== deleteId));
      setDeleteId(null);
    } catch (err) {
      console.error("Delete Error:", err);
      toast.error('Delete nahi ho saka. Dobara try karein.');
    } finally {
      setDeleting(false);
    }
  };

  const handleReportSubmit = async () => {
    if (!reportFakeId || !currentUser) return;

    try {
      setReportingFake(true);
      await addDoc(collection(db, 'reports'), {
        phoneId: reportFakeId,
        reporterId: currentUser.uid,
        reporterEmail: currentUser.email || '',
        createdAt: serverTimestamp(),
        reason: 'User flagged as fake/suspicious'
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

  const shareOnWhatsApp = (entry: Report) => {
    const alertType = entry.reportType === 'lost' ? 'GUMSHUDA' : 'CHORI SHUDA';
    const phoneName = [entry.brand, entry.model].filter(Boolean).join(' ').trim() || 'Unknown';
    const maskedImei = maskIMEI(entry.imei);
    const city = entry.city || 'N/A';
    const dateText = formatShareDate(entry.lossDateTime);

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

  useEffect(() => {
    let active = true;
    const isAdminUser = isVerifiedAdmin(currentUser);

    const loadPrivateMap = async (): Promise<Record<string, any>> => {
      if (!currentUser) return {};
      try {
        const privQuery = isAdminUser
          ? query(collection(db, 'phonePrivate'), limit(100))
          : query(collection(db, 'phonePrivate'), where('userId', '==', currentUser.uid));
        const privSnap = await getDocs(privQuery);
        const map: Record<string, any> = {};
        privSnap.docs.forEach((d) => {
          map[d.id] = d.data();
        });
        return map;
      } catch {
        return {};
      }
    };

    const q = query(collection(db, 'phones'), limit(20));

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const privateMap = await loadPrivateMap();
      if (!active) return;

      const data = snapshot.docs.map((docSnap) => {
        const base = docSnap.data() as Record<string, any>;
        const priv = privateMap[docSnap.id];
        return {
          ...base,
          ...(priv || {}),
          id: docSnap.id,
        } as Report;
      });

      data.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });

      setPhones(data);
      phonesCache.data = data;
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'phones');
      setLoading(false);
    });

    // Efficient server-side counts (no full-collection download)
    const loadCounts = async () => {
      try {
        const [totalSnap, recoveredSnap] = await Promise.all([
          getCountFromServer(collection(db, 'phones')),
          getCountFromServer(query(collection(db, 'phones'), where('status', '==', 'recovered'))),
        ]);
        if (!active) return;
        setTotalPhones(totalSnap.data().count);
        setRecoveredPhones(recoveredSnap.data().count);
      } catch (error) {
        console.warn('Count query error:', error);
      }
    };
    loadCounts();

    localStorage.setItem('pakimei_last_visited_feed', Date.now().toString());

    return () => {
      active = false;
      unsubscribe();
    };
  }, [currentUser?.uid, currentUser?.email, currentUser?.emailVerified]);

  const maskIMEI = (imei: string) => {
    if (!imei) return "●●●●●●●●●●●●●●●";
    if (imei.length < 5) return imei;
    const firstTwo = imei.substring(0, 2);
    const lastTwo = imei.substring(imei.length - 2);
    return `${firstTwo}●●●●●●●●●●●${lastTwo}`;
  };

  const maskText = (text: string) => "●●●●";
  const maskPhone = (phone: string) => {
    if (!phone) return "03●●●●●●●●●";
    return phone.substring(0, 3) + "●●●●●●●●";
  };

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

  const getTimeAgo = (timestamp: any) => {
    if (!timestamp) return "";
    const date = timestamp.toDate();
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-12">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-4xl md:text-5xl font-black text-white tracking-tighter uppercase italic"
        >
          {t('feed_title')}
        </motion.h1>
        <p className="mt-4 text-white/60 max-w-2xl mx-auto text-lg">
          {t('feed_subtitle')}
        </p>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 px-0 sm:px-4">
        {/* Total Registered */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-2xl p-5 text-center border border-white/10 hover:border-pak-red/30 transition-all group"
        >
          <div className="font-display font-black text-3xl md:text-4xl text-pak-red group-hover:scale-110 transition-transform">
            {totalPhones}
          </div>
          <div className="text-white/60 text-[10px] font-black uppercase tracking-widest mt-2">
            📱 Total Registered
          </div>
        </motion.div>

        {/* Recovered */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-5 text-center border border-pak-teal/30 hover:bg-pak-teal/5 transition-all group"
        >
          <div className="font-display font-black text-3xl md:text-4xl text-pak-teal group-hover:scale-110 transition-transform">
            {recoveredPhones}
          </div>
          <div className="text-white/60 text-[10px] font-black uppercase tracking-widest mt-2">
            ✅ Phones Wapas Mile
          </div>
        </motion.div>

        {/* Active Reports */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl p-5 text-center border border-pak-orange/30 hover:bg-pak-orange/5 transition-all group"
        >
          <div className="font-display font-black text-3xl md:text-4xl text-pak-orange group-hover:scale-110 transition-transform">
            {totalPhones - recoveredPhones}
          </div>
          <div className="text-white/60 text-[10px] font-black uppercase tracking-widest mt-2">
            🔍 Active Reports
          </div>
        </motion.div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(6).fill(0).map((_, i) => <SkeletonCard key={i} isDark={isDark} />)}
        </div>
      ) : phones.length === 0 ? (
        <div className="text-center py-20 card-glass rounded-3xl p-10 border border-white/10">
          <Smartphone size={64} className="mx-auto text-white/20 mb-6" />
          <h3 className="text-2xl font-bold text-white mb-4">{t('feed_empty')}</h3>
          <p className="text-white/40">Abhi tak koi entry nahi hui. Pehle register karne wale banein!</p>
        </div>
      ) : (
        <div className="space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {phones.map((report, idx) => (
              <PhoneCard 
                key={report.id}
                report={report}
                idx={idx}
                currentUser={currentUser}
                t={t}
                signInWithGoogle={signInWithGoogle}
                onEdit={handleEdit}
                onDelete={setDeleteId}
                onReportFake={setReportFakeId}
                onRecovery={setRecoveryEntry}
                onShare={shareOnWhatsApp}
                maskIMEI={maskIMEI}
                maskText={maskText}
                formatDate={formatDate}
                getTimeAgo={getTimeAgo}
                isDark={isDark}
              />
            ))}
          </div>
        </div>
      )}

      {/* Report Fake Modal */}
      <AnimatePresence>
        {reportFakeId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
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
              className="relative w-full max-w-sm glass p-8 text-center"
            >
              <div className="mb-6 flex justify-center">
                <div className="rounded-full bg-pak-orange/10 p-5 text-pak-orange border border-pak-orange/20">
                  <AlertTriangle size={40} />
                </div>
              </div>
              
              <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">
                🚩 Report Fake Entry?
              </h3>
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

              <button 
                onClick={() => setReportFakeId(null)}
                className="absolute right-4 top-4 text-white/20 hover:text-white"
              >
                <X size={24} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteId && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteId(null)}
              className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm glass p-8 text-center"
            >
              <div className="mb-6 flex justify-center">
                <div className="rounded-full bg-pak-red/10 p-5 text-pak-red border border-pak-red/20">
                  <AlertTriangle size={40} />
                </div>
              </div>
              
              <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">
                ⚠️ Entry Delete Karein?
              </h3>
              <p className="text-white/60 mb-8 leading-relaxed">
                Kya aap waqai apni entry delete karna chahte hain? 
                <br />
                <span className="font-bold text-pak-red">Yeh action wapas nahi ho sakta.</span>
              </p>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="btn-glass-primary w-full py-4 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2"
                >
                  {deleting ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
                  Haan, Delete Karein
                </button>
                <button
                  onClick={() => setDeleteId(null)}
                  disabled={deleting}
                  className="w-full py-4 rounded-xl font-bold uppercase tracking-widest text-sm text-white/40 hover:text-white transition-colors"
                >
                  Nahi, Wapas Jao
                </button>
              </div>

              <button 
                onClick={() => setDeleteId(null)}
                className="absolute right-4 top-4 text-white/20 hover:text-white"
              >
                <X size={24} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Entry Modal */}
      <AnimatePresence>
        {editingEntry && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingEntry(null)}
              className="absolute inset-0 bg-navy-950/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg glass p-8 overflow-y-auto max-h-[90vh] z-10"
            >
              <h3 className="text-2xl font-black text-white mb-6 uppercase tracking-tight italic">
                ✏️ Edit Entry
              </h3>

              <div className="space-y-6">
                {/* Non-editable */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">IMEI</label>
                    <input disabled value={editingEntry.imei} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/40 cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">Owner CNIC</label>
                    <input disabled value={(editingEntry as any).nicNumber || '●●●●●●●●'} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/40 cursor-not-allowed" />
                  </div>
                </div>

                {/* Editable */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">Model</label>
                    <input 
                      value={editForm.model} 
                      onChange={e => setEditForm({...editForm, model: e.target.value})}
                      className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white focus:border-pak-teal transition-all outline-none" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">Color</label>
                    <input 
                      value={editForm.color} 
                      onChange={e => setEditForm({...editForm, color: e.target.value})}
                      className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white focus:border-pak-teal transition-all outline-none" 
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">Loss Location</label>
                  <input 
                    value={editForm.lossLocation} 
                    onChange={e => setEditForm({...editForm, lossLocation: e.target.value})}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white focus:border-pak-teal transition-all outline-none" 
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">Details</label>
                  <textarea 
                    value={editForm.description} 
                    onChange={e => setEditForm({...editForm, description: e.target.value})}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white focus:border-pak-teal transition-all outline-none h-24 resize-none" 
                    placeholder="Wazahat karein..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">Mobile Number</label>
                    <input 
                      value={editForm.contactNumber} 
                      onChange={e => setEditForm({...editForm, contactNumber: e.target.value})}
                      className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white focus:border-pak-teal transition-all outline-none" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1 block">WhatsApp</label>
                    <input 
                      value={editForm.whatsappNumber} 
                      onChange={e => setEditForm({...editForm, whatsappNumber: e.target.value})}
                      className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white focus:border-pak-teal transition-all outline-none" 
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-4">
                  <button
                    onClick={handleSaveEdit}
                    disabled={savingEdit}
                    className="w-full bg-pak-teal text-navy-950 py-4 rounded-xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg"
                  >
                    {savingEdit ? <Loader2 className="animate-spin" size={18} /> : null}
                    Save Changes
                  </button>
                  <button
                    onClick={() => setEditingEntry(null)}
                    disabled={savingEdit}
                    className="w-full py-4 rounded-xl font-bold uppercase tracking-widest text-sm text-white/40 hover:text-white transition-colors"
                  >
                    Wapas Jao
                  </button>
                </div>
              </div>

              <button 
                onClick={() => setEditingEntry(null)}
                className="absolute right-4 top-4 text-white/20 hover:text-white"
              >
                <X size={24} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <RecoveryModal 
        isOpen={!!recoveryEntry}
        onClose={() => setRecoveryEntry(null)}
        entry={recoveryEntry}
      />
    </div>
  );
};

export default FeedPage;
