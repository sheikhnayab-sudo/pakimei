import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { db } from '../firebase';
import { 
  collection, 
  query, 
  where,
  onSnapshot, 
  doc, 
  deleteDoc,
  updateDoc, 
  orderBy,
  writeBatch,
  getDoc,
  getDocs,
  serverTimestamp,
  type DocumentReference
} from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  Trash2, 
  Search, 
  Calendar, 
  MapPin, 
  Loader2,
  TrendingUp,
  LayoutGrid,
  Download,
  Eye,
  ExternalLink,
  MessageCircle,
  Phone,
  Hash,
  Smartphone,
  User,
  Clock,
  ShieldCheck,
  FileText,
  RotateCcw,
  Edit,
  X,
  Save,
  Trash,
  Store
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatWhatsAppNumber } from '../constants';

import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { isSafeHttpsUrl, isVerifiedAdmin, sanitizeOptionalHttpsUrl } from '../lib/security';
import MigrationPanel from './MigrationPanel';

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'verified':
      return 'bg-[#15803d] text-[#ffffff] border-[#15803d]';
    case 'flagged':
      return 'bg-[#dc2626] text-[#ffffff] border-[#dc2626]';
    case 'recovered':
      return 'bg-[#1d4ed8] text-[#ffffff] border-[#1d4ed8]';
    default:
      return 'bg-[#b45309] text-[#ffffff] border-[#b45309]';
  }
}

const AdminPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isAdminUser = isVerifiedAdmin(currentUser);
  const [publicEntries, setPublicEntries] = useState<any[]>([]);
  const [privateMap, setPrivateMap] = useState<Record<string, any>>({});
  const [shopAlerts, setShopAlerts] = useState<any[]>([]);
  const [markingAlertId, setMarkingAlertId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'verified' | 'flagged' | 'pending'>('all');
  const [editingEntry, setEditingEntry] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deleteAlertTarget, setDeleteAlertTarget] = useState<any | null>(null);
  const [isDeletingAlert, setIsDeletingAlert] = useState(false);
  const [deleteAlertError, setDeleteAlertError] = useState<string | null>(null);
  const [shopAlertNotice, setShopAlertNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const entries = publicEntries.map((pub) => ({
    ...pub,
    ...(privateMap[pub.id] || {}),
    id: pub.id,
  }));

  useEffect(() => {
    if (!isAdminUser) {
      setLoading(false);
      return;
    }

    const qPhones = query(collection(db, 'phones'), orderBy('createdAt', 'desc'));
    const unsubscribePhones = onSnapshot(qPhones, (snapshot) => {
      const data = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
      }));
      setPublicEntries(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'phones');
      setLoading(false);
    });

    const unsubscribePrivate = onSnapshot(collection(db, 'phonePrivate'), (snapshot) => {
      const map: Record<string, any> = {};
      snapshot.docs.forEach((docSnap) => {
        map[docSnap.id] = docSnap.data();
      });
      setPrivateMap(map);
    }, (error) => {
      console.warn('Unable to read phonePrivate:', error);
    });

    const qShopAlerts = query(collection(db, 'shopAlerts'), orderBy('createdAt', 'desc'));
    const unsubscribeShopAlerts = onSnapshot(qShopAlerts, (snapshot) => {
      const data = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setShopAlerts(data);
    }, (error) => {
      console.warn('Unable to read shopAlerts:', error);
    });

    return () => {
      unsubscribePhones();
      unsubscribePrivate();
      unsubscribeShopAlerts();
    };
  }, [currentUser, isAdminUser]);

  if (!currentUser || !isAdminUser) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center p-4 ${
          isDark ? 'bg-[#0f172a]' : 'bg-[#f1f5f9]'
        }`}
      >
        <div
          className={`p-10 sm:p-12 rounded-3xl text-center max-w-md border ${
            isDark
              ? 'bg-[#1e293b] border-[#334155] shadow-lg'
              : 'bg-[#ffffff] border-[#cbd5e1] shadow-sm'
          }`}
        >
          <AlertTriangle
            className={`mx-auto mb-6 ${isDark ? 'text-[#f87171]' : 'text-[#dc2626]'}`}
            size={64}
          />
          <h1
            className={`text-3xl font-extrabold mb-4 tracking-tight ${
              isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
            }`}
          >
            Access Denied
          </h1>
          <p
            className={`text-[15px] mb-8 font-medium leading-relaxed ${
              isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
            }`}
          >
            This page is restricted to authorized administrative personnel only.
          </p>
          <a
            href="/"
            className="inline-block px-8 py-3.5 rounded-2xl bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] font-bold text-[15px] transition-colors"
          >
            Return Home
          </a>
        </div>
      </div>
    );
  }

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'phones', id), {
        status: newStatus,
        verified: newStatus === 'verified'
      });
      toast.success(`Entry marked as ${newStatus} ✅`);
    } catch (err) {
      console.error("Update error:", err);
      toast.error('Update failed.');
    }
  };

  const handleMarkShopAlertHandled = async (alertId: string) => {
    setMarkingAlertId(alertId);
    try {
      await updateDoc(doc(db, 'shopAlerts', alertId), {
        status: 'handled',
        handledAt: serverTimestamp(),
      });
      toast.success('Shop alert marked as handled ✅');
    } catch (err) {
      console.error('Mark shop alert handled error:', err);
      toast.error('Failed to update shop alert.');
    } finally {
      setMarkingAlertId(null);
    }
  };

  const openDeleteShopAlertModal = (alert: any) => {
    if (!isVerifiedAdmin(currentUser)) {
      const msg = 'Access denied: Only a verified admin can delete shop alerts.';
      setShopAlertNotice({ type: 'error', message: msg });
      toast.error(msg);
      return;
    }
    setDeleteAlertTarget(alert);
    setDeleteAlertError(null);
  };

  const closeDeleteShopAlertModal = () => {
    if (isDeletingAlert) return;
    setDeleteAlertTarget(null);
    setDeleteAlertError(null);
  };

  const handleConfirmDeleteShopAlert = async () => {
    if (!deleteAlertTarget) return;
    const alert = deleteAlertTarget;
    const alertId = String(alert.id || '');
    const shopLabel = alert.shopName || 'Shop Alert';
    const imeiLabel = alert.imei || 'N/A';

    if (!isVerifiedAdmin(currentUser)) {
      const msg = 'Access denied: Only a verified admin can delete shop alerts.';
      setDeleteAlertError(msg);
      setShopAlertNotice({ type: 'error', message: msg });
      toast.error(msg);
      return;
    }

    if (!alertId) {
      setDeleteAlertError('Invalid shop alert ID.');
      return;
    }

    setIsDeletingAlert(true);
    setDeleteAlertError(null);
    setShopAlertNotice(null);
    const toastId = toast.loading(`Deleting shop alert from ${shopLabel}...`);

    try {
      await deleteDoc(doc(db, 'shopAlerts', alertId));
      setShopAlerts((prev) => prev.filter((a) => a.id !== alertId));
      const successMsg = `Deleted shop alert from ${shopLabel} (IMEI: ${imeiLabel}).`;
      setDeleteAlertTarget(null);
      setDeleteAlertError(null);
      setShopAlertNotice({ type: 'success', message: successMsg });
      toast.success(successMsg, { id: toastId, duration: 5000 });
    } catch (err: any) {
      console.error('Delete shop alert error:', err);
      const exactError = err?.code
        ? `${err.code}: ${err.message || String(err)}`
        : String(err?.message || err);
      const errMsg = `Failed to delete shop alert from ${shopLabel} (IMEI: ${imeiLabel}): ${exactError}`;
      setDeleteAlertError(errMsg);
      setShopAlertNotice({ type: 'error', message: errMsg });
      toast.error(errMsg, { id: toastId, duration: 8000 });
    } finally {
      setIsDeletingAlert(false);
    }
  };

  const openDeleteModal = (entry: any) => {
    if (!isVerifiedAdmin(currentUser)) {
      const msg = 'Access denied: Only a verified admin can permanently delete entries.';
      setDeleteNotice({ type: 'error', message: msg });
      toast.error(msg);
      return;
    }
    setDeleteTarget(entry);
    setDeleteConfirmText('');
    setDeleteError(null);
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteTarget(null);
    setDeleteConfirmText('');
    setDeleteError(null);
  };

  const handleConfirmPermanentDelete = async () => {
    if (!deleteTarget) return;
    const entry = deleteTarget;
    const entryId: string = String(entry.id || '');
    const modelLabel = `${entry.brand || ''} ${entry.model || ''}`.trim() || 'Unknown Model';
    const imeiLabel = entry.imei || 'N/A';

    if (!isVerifiedAdmin(currentUser)) {
      const msg = 'Access denied: Only a verified admin can permanently delete entries.';
      setDeleteError(msg);
      setDeleteNotice({ type: 'error', message: msg });
      toast.error(msg);
      return;
    }

    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE in uppercase to confirm.');
      return;
    }

    if (!entryId) {
      const msg = 'Invalid entry ID.';
      setDeleteError(msg);
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    setDeleteNotice(null);
    const toastId = toast.loading(`Permanently deleting ${modelLabel} (${imeiLabel})...`);

    try {
      const toDelete = new Map<string, { ref: DocumentReference; col: string }>();
      const registerDoc = (ref: DocumentReference, col: string) => {
        toDelete.set(ref.path, { ref, col });
      };

      const directCollections = [
        'phones',
        'phonePrivate',
        'recoveries',
        'reports',
        'flagged',
        'shopAlerts',
        'trash',
        'phones_legacy_backup',
        'recoveries_legacy_backup',
      ] as const;

      // 1) Check direct document IDs across primary, related, trash, and backup collections
      const directSnaps = await Promise.all(
        directCollections.map(async (col) => ({
          col,
          snap: await getDoc(doc(db, col, entryId)),
        }))
      );
      for (const { col, snap } of directSnaps) {
        if (snap.exists()) {
          registerDoc(snap.ref, col);
        }
      }

      // 2) Query all related documents across collections
      const relatedQueries: Array<{ col: string; q: ReturnType<typeof query> }> = [
        { col: 'recoveries', q: query(collection(db, 'recoveries'), where('phoneId', '==', entryId)) },
        { col: 'reports', q: query(collection(db, 'reports'), where('phoneId', '==', entryId)) },
        { col: 'flagged', q: query(collection(db, 'flagged'), where('phoneId', '==', entryId)) },
        { col: 'shopAlerts', q: query(collection(db, 'shopAlerts'), where('reportId', '==', entryId)) },
        { col: 'trash', q: query(collection(db, 'trash'), where('phoneId', '==', entryId)) },
        { col: 'trash', q: query(collection(db, 'trash'), where('reportId', '==', entryId)) },
        { col: 'trash', q: query(collection(db, 'trash'), where('originalId', '==', entryId)) },
        { col: 'phones_legacy_backup', q: query(collection(db, 'phones_legacy_backup'), where('phoneId', '==', entryId)) },
        { col: 'recoveries_legacy_backup', q: query(collection(db, 'recoveries_legacy_backup'), where('phoneId', '==', entryId)) },
      ];

      const queryResults = await Promise.all(
        relatedQueries.map(async ({ col, q }) => ({
          col,
          snap: await getDocs(q),
        }))
      );

      const recoveryBackupChecks: Promise<void>[] = [];
      for (const { col, snap } of queryResults) {
        snap.docs.forEach((d) => {
          registerDoc(d.ref, col);
          if (col === 'recoveries') {
            recoveryBackupChecks.push(
              getDoc(doc(db, 'recoveries_legacy_backup', d.id)).then((bSnap) => {
                if (bSnap.exists()) {
                  registerDoc(bSnap.ref, 'recoveries_legacy_backup');
                }
              })
            );
          }
        });
      }

      if (recoveryBackupChecks.length > 0) {
        await Promise.all(recoveryBackupChecks);
      }

      // 3) Commit deletes in safe batches (Firestore max 500 writes/batch)
      const items = Array.from(toDelete.values());
      const CHUNK_SIZE = 450;
      for (let i = 0; i < items.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const chunk = items.slice(i, i + CHUNK_SIZE);
        for (const item of chunk) {
          batch.delete(item.ref);
        }
        await batch.commit();
      }

      // Tally deleted docs by collection
      const counts: Record<string, number> = {};
      for (const item of items) {
        counts[item.col] = (counts[item.col] || 0) + 1;
      }
      const breakdown = Object.entries(counts)
        .map(([col, count]) => `${col}: ${count}`)
        .join(', ');

      setPublicEntries((prev) => prev.filter((e) => e.id !== entryId));
      setPrivateMap((prev) => {
        if (!(entryId in prev)) return prev;
        const next = { ...prev };
        delete next[entryId];
        return next;
      });
      setShopAlerts((prev) => prev.filter((a) => a.reportId !== entryId));

      const successMsg =
        items.length > 0
          ? `Permanently deleted ${modelLabel} (IMEI: ${imeiLabel}) — ${items.length} document(s) removed (${breakdown}).`
          : `No matching documents found for ${modelLabel} (IMEI: ${imeiLabel}).`;

      setDeleteTarget(null);
      setDeleteConfirmText('');
      setDeleteError(null);
      setDeleteNotice({ type: 'success', message: successMsg });
      toast.success(successMsg, { id: toastId, duration: 6000 });
    } catch (err: any) {
      console.error('Permanent delete error:', err);
      const exactError = err?.code
        ? `${err.code}: ${err.message || String(err)}`
        : String(err?.message || err);
      const errMsg = `Failed to permanently delete ${modelLabel} (IMEI: ${imeiLabel}): ${exactError}`;
      setDeleteError(errMsg);
      setDeleteNotice({ type: 'error', message: errMsg });
      toast.error(errMsg, { id: toastId, duration: 8000 });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditSave = async (updatedData: any) => {
    const t = toast.loading("Saving changes...");
    try {
      const { id, ...data } = updatedData;
      const existingPub = publicEntries.find((e) => e.id === id) || {};
      const existingPriv = privateMap[id] || {};
      const batch = writeBatch(db);

      const publicDoc: Record<string, any> = {
        userId: String(data.userId || existingPub.userId || '').slice(0, 128),
        brand: String(data.brand || existingPub.brand || 'Unknown').slice(0, 60),
        model: String(data.model || '').slice(0, 100),
        color: String(data.color || '').slice(0, 50),
        city: String(data.city || existingPub.city || 'Unknown').slice(0, 80),
        imei: String(data.imei || existingPub.imei || '').replace(/\D/g, '').slice(0, 15),
        imei2: /^\d{15}$/.test(String(data.imei2 || existingPub.imei2 || ''))
          ? String(data.imei2 || existingPub.imei2)
          : '',
        reportType: data.reportType === 'lost' ? 'lost' : 'stolen',
        lossDateTime: String(data.lossDateTime || existingPub.lossDateTime || '').slice(0, 64),
        lossLocation: String(data.lossLocation || '').slice(0, 200),
        description: String(data.description || '').slice(0, 2000),
        hasPoliceReport: (data.hasPoliceReport || existingPub.hasPoliceReport) === 'yes' ? 'yes' : 'no',
        proofType: ['police_report', 'box_image', 'purchase_slip'].includes(data.proofType || existingPub.proofType)
          ? (data.proofType || existingPub.proofType)
          : 'box_image',
        status: ['pending', 'verified', 'flagged', 'recovered'].includes(data.status)
          ? data.status
          : (existingPub.status || 'pending'),
        verified: data.status === 'verified',
        createdAt: existingPub.createdAt || data.createdAt,
      };
      if (existingPub.updatedAt) publicDoc.updatedAt = existingPub.updatedAt;
      if (existingPub.recoveredAt) publicDoc.recoveredAt = existingPub.recoveredAt;
      if (existingPub.foundBy) publicDoc.foundBy = existingPub.foundBy;
      if (existingPub.finderCity) publicDoc.finderCity = existingPub.finderCity;
      if (typeof existingPub.recoveryNote === 'string') publicDoc.recoveryNote = existingPub.recoveryNote;

      batch.set(doc(db, 'phones', id), publicDoc);

      const privRef = doc(db, 'phonePrivate', id);
      const privSnap = await getDoc(privRef);
      if (privSnap.exists() || existingPriv.userId) {
        const addr = data.address && typeof data.address === 'object'
          ? data.address
          : (existingPriv.address && typeof existingPriv.address === 'object' ? existingPriv.address : {});
        batch.set(privRef, {
          userId: String(existingPriv.userId || data.userId || existingPub.userId || '').slice(0, 128),
          userEmail: String(existingPriv.userEmail || data.userEmail || '').slice(0, 200),
          ownerName: String(data.ownerName || existingPriv.ownerName || 'Unknown').slice(0, 100),
          nicNumber: String(data.nicNumber || existingPriv.nicNumber || '').slice(0, 30),
          address: {
            street: String(addr.street || '').slice(0, 200),
            town: String(addr.town || '').slice(0, 100),
            city: String(data.city || addr.city || '').slice(0, 80),
          },
          contactNumber: String(data.contactNumber || '').slice(0, 25),
          whatsappNumber: String(data.whatsappNumber || '').slice(0, 25),
          selfieImageUrl: sanitizeOptionalHttpsUrl(data.selfieImageUrl ?? existingPriv.selfieImageUrl),
          proofImageUrl: sanitizeOptionalHttpsUrl(data.proofImageUrl ?? existingPriv.proofImageUrl),
          createdAt: existingPriv.createdAt || existingPub.createdAt || data.createdAt,
        });
      }

      await batch.commit();
      toast.success('Entry updated successfully 💾', { id: t });
      setEditingEntry(null);
    } catch (err) {
      console.error("Edit error:", err);
      toast.error('Failed to save changes.', { id: t });
    }
  };

  const pendingShopAlertsCount = shopAlerts.filter((a) => a.status === 'pending').length;

  const stats = {
    total: entries.length,
    pending: entries.filter(e => e.status === 'pending').length,
    verified: entries.filter(e => e.status === 'verified').length,
    flagged: entries.filter(e => e.status === 'flagged').length,
  };

  const filteredEntries = entries.filter(entry => {
    const searchString = searchTerm.toLowerCase();
    const matchSearch = 
      (entry.imei || '').toLowerCase().includes(searchString) ||
      (entry.ownerName || '').toLowerCase().includes(searchString) ||
      (entry.city || '').toLowerCase().includes(searchString) ||
      (entry.nicNumber || '').toLowerCase().includes(searchString) ||
      (entry.brand + ' ' + (entry.model || '')).toLowerCase().includes(searchString);
    
    const matchTab = activeTab === 'all' || entry.status === activeTab;
    return matchSearch && matchTab;
  });

  const formatDate = (date: any) => {
    if (!date) return 'N/A';
    try {
      const d = date?.toDate ? date.toDate() : new Date(date);
      if (isNaN(d.getTime())) return String(date);
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      return `${day}-${month}-${year} ${hours}:${minutes}`;
    } catch {
      return String(date);
    }
  };

  return (
    <div
      className={`min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8 ${
        isDark ? 'bg-[#0f172a] text-[#f8fafc]' : 'bg-[#f1f5f9] text-[#0f172a]'
      }`}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 mb-2"
            >
              <div
                className={`p-2 rounded-xl border ${
                  isDark
                    ? 'bg-[#112a2e] border-[#0f766e] text-[#5eead4]'
                    : 'bg-[#ccfbf1] border-[#0f766e] text-[#0f766e]'
                }`}
              >
                <ShieldCheck size={24} />
              </div>
              <span
                className={`font-bold uppercase tracking-wider text-[15px] ${
                  isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'
                }`}
              >
                Admin Control Center
              </span>
            </motion.div>
            <h1
              className={`font-display text-4xl sm:text-5xl font-extrabold tracking-tight ${
                isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
              }`}
            >
              Manage{' '}
              <span className={isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'}>
                Registry
              </span>
            </h1>
          </div>
          
          <div
            className={`rounded-2xl flex items-center px-4 border w-full md:w-[420px] transition-all focus-within:ring-2 focus-within:ring-[#0f766e] ${
              isDark
                ? 'bg-[#1e293b] border-[#475569]'
                : 'bg-[#ffffff] border-[#94a3b8] shadow-sm'
            }`}
          >
            <Search
              className={`shrink-0 ${isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'}`}
              size={22}
            />
            <input 
              type="text"
              placeholder="IMEI, Name, CNIC, or City..."
              className={`bg-transparent border-none p-3.5 w-full outline-none text-[15px] font-medium ${
                isDark
                  ? 'text-[#f8fafc] placeholder:text-[#94a3b8]'
                  : 'text-[#0f172a] placeholder:text-[#64748b]'
              }`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* ONE-TIME ADMIN MIGRATION TOOL */}
        <MigrationPanel />

        {/* STATS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total" value={stats.total} icon={<LayoutGrid />} variant="neutral" isDark={isDark} delay={0} />
          <StatCard title="Pending" value={stats.pending} icon={<Clock />} variant="pending" isDark={isDark} delay={0.05} />
          <StatCard title="Verified" value={stats.verified} icon={<CheckCircle2 />} variant="verified" isDark={isDark} delay={0.1} />
          <StatCard title="Flagged" value={stats.flagged} icon={<AlertTriangle />} variant="flagged" isDark={isDark} delay={0.15} />
        </div>

        {/* SHOP ALERTS SECTION (Admin Only) */}
        <section
          className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${
            isDark
              ? 'bg-[#1e293b] border-[#d97706] shadow-lg'
              : 'bg-[#ffffff] border-[#f59e0b] shadow-sm'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${
              isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`rounded-2xl border p-3 ${
                  isDark
                    ? 'border-[#b45309] bg-[#271f14] text-[#fcd34d]'
                    : 'border-[#f59e0b] bg-[#fef3c7] text-[#92400e]'
                }`}
              >
                <Store size={24} />
              </div>
              <div>
                <h2
                  className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
                    isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
                  }`}
                >
                  Shop Alerts
                </h2>
                <p
                  className={`text-[15px] font-medium ${
                    isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                  }`}
                >
                  Newest first &bull; {shopAlerts.length} total
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#b45309] px-5 py-2.5 text-[15px] font-bold text-[#ffffff]">
              <Clock size={16} /> Pending: {pendingShopAlertsCount}
            </div>
          </div>

          {shopAlertNotice && (
            <div
              role="status"
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                shopAlertNotice.type === 'success'
                  ? isDark
                    ? 'bg-[#052e16] border-[#22c55e] text-[#f0fdf4]'
                    : 'bg-[#f0fdf4] border-[#15803d] text-[#14532d]'
                  : isDark
                    ? 'bg-[#2a1517] border-[#ef4444] text-[#fef2f2]'
                    : 'bg-[#fef2f2] border-[#dc2626] text-[#991b1b]'
              }`}
            >
              <div className="flex items-start gap-3">
                {shopAlertNotice.type === 'success' ? (
                  <CheckCircle2 className="shrink-0 mt-0.5" size={20} />
                ) : (
                  <AlertTriangle className="shrink-0 mt-0.5" size={20} />
                )}
                <p className="text-[15px] font-semibold leading-relaxed break-words">
                  {shopAlertNotice.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShopAlertNotice(null)}
                aria-label="Dismiss shop alert message"
                className={`p-1 rounded-lg cursor-pointer shrink-0 transition-colors ${
                  shopAlertNotice.type === 'success'
                    ? isDark
                      ? 'hover:bg-[#14532d]'
                      : 'hover:bg-[#dcfce7]'
                    : isDark
                      ? 'hover:bg-[#450a0a]'
                      : 'hover:bg-[#fee2e2]'
                }`}
              >
                <X size={20} />
              </button>
            </div>
          )}

          {shopAlerts.length === 0 ? (
            <div
              className={`py-10 text-center text-[15px] font-medium ${
                isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
              }`}
            >
              No shop alerts received yet.
            </div>
          ) : (
            <div className="space-y-5">
              {shopAlerts.map((alert) => {
                const reportPub = publicEntries.find((e) => e.id === alert.reportId);
                const reportPriv = privateMap[alert.reportId];
                const isPending = alert.status === 'pending';
                const shopPhoneClean = String(alert.phone || '').replace(/[^\d+]/g, '');
                const ownerPhoneClean = String(reportPriv?.contactNumber || '').replace(/[^\d+]/g, '');
                const shopWa = formatWhatsAppNumber(String(alert.phone || ''));
                const ownerWa = formatWhatsAppNumber(String(reportPriv?.whatsappNumber || ''));

                return (
                  <div
                    key={alert.id}
                    className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${
                      isPending
                        ? isDark
                          ? 'border-[#d97706] bg-[#271f14]'
                          : 'border-[#f59e0b] bg-[#fffbeb]'
                        : isDark
                          ? 'border-[#334155] bg-[#0f172a]'
                          : 'border-[#cbd5e1] bg-[#f8fafc]'
                    }`}
                  >
                    <div
                      className={`flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${
                        isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`rounded-full px-3.5 py-1 text-[15px] font-bold border ${
                              isPending
                                ? 'bg-[#b45309] text-[#ffffff] border-[#b45309]'
                                : 'bg-[#0f766e] text-[#ffffff] border-[#0f766e]'
                            }`}
                          >
                            {isPending ? 'PENDING' : 'HANDLED'}
                          </span>
                          <span
                            className={`font-mono text-[15px] font-bold ${
                              isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'
                            }`}
                          >
                            IMEI: {alert.imei}
                          </span>
                          <span
                            className={`font-mono text-[15px] ${
                              isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                            }`}
                          >
                            Report: #{String(alert.reportId || '').slice(0, 8).toUpperCase()}
                          </span>
                        </div>
                        <div
                          className={`text-[15px] font-medium ${
                            isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                          }`}
                        >
                          Submitted: {formatDate(alert.createdAt)}
                          {alert.handledAt ? ` • Handled: ${formatDate(alert.handledAt)}` : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {isPending ? (
                          <button
                            type="button"
                            onClick={() => handleMarkShopAlertHandled(alert.id)}
                            disabled={markingAlertId === alert.id}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] px-5 py-2.5 text-[15px] font-bold text-[#ffffff] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-[#475569]"
                          >
                            {markingAlertId === alert.id ? (
                              <Loader2 className="animate-spin" size={16} />
                            ) : (
                              <CheckCircle2 size={16} />
                            )}
                            Mark handled
                          </button>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-[15px] font-bold ${
                              isDark
                                ? 'border-[#0f766e] bg-[#112a2e] text-[#5eead4]'
                                : 'border-[#0f766e] bg-[#ccfbf1] text-[#0f766e]'
                            }`}
                          >
                            <CheckCircle2 size={16} /> Handled
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openDeleteShopAlertModal(alert)}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] px-5 py-2.5 text-[15px] font-bold text-[#ffffff] transition-colors cursor-pointer"
                        >
                          <Trash2 size={16} /> Delete
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Shop Details */}
                      <div
                        className={`space-y-3.5 rounded-2xl border p-5 ${
                          isDark
                            ? 'border-[#334155] bg-[#1e293b]'
                            : 'border-[#cbd5e1] bg-[#ffffff]'
                        }`}
                      >
                        <h3
                          className={`flex items-center gap-2 text-[15px] font-bold uppercase tracking-wide ${
                            isDark ? 'text-[#fcd34d]' : 'text-[#92400e]'
                          }`}
                        >
                          <Store size={18} /> Shop Details
                        </h3>
                        <InfoRow label="Shop Name" value={alert.shopName} bold isDark={isDark} />
                        <InfoRow label="Contact Person" value={alert.contactPerson} icon={<User size={16} />} isDark={isDark} />
                        <InfoRow
                          label="Phone"
                          value={alert.phone}
                          icon={<Phone size={16} />}
                          link={shopPhoneClean ? `tel:${shopPhoneClean}` : undefined}
                          isDark={isDark}
                        />
                        {shopWa && /^\d{10,15}$/.test(shopWa) && (
                          <InfoRow
                            label="Shop WhatsApp"
                            value={alert.phone}
                            icon={<MessageCircle size={16} className={isDark ? 'text-[#4ade80]' : 'text-[#15803d]'} />}
                            link={`https://wa.me/${shopWa}`}
                            linkText="Open Chat"
                            whatsapp
                            isDark={isDark}
                          />
                        )}
                        <InfoRow label="Shop Address" value={alert.shopAddress} icon={<MapPin size={16} />} isDark={isDark} />
                        <InfoRow label="Google Email" value={alert.reporterEmail} isDark={isDark} />
                        {alert.note && (
                          <div
                            className={`pt-3 border-t ${
                              isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
                            }`}
                          >
                            <span
                              className={`text-[15px] font-semibold block mb-1 ${
                                isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                              }`}
                            >
                              Short Note
                            </span>
                            <p
                              className={`text-[15px] leading-relaxed ${
                                isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
                              }`}
                            >
                              {alert.note}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Owner Private Contact Details (Admin only) */}
                      <div
                        className={`space-y-3.5 rounded-2xl border p-5 ${
                          isDark
                            ? 'border-[#0f766e] bg-[#112a2e]'
                            : 'border-[#5eead4] bg-[#f0fdfa]'
                        }`}
                      >
                        <h3
                          className={`flex items-center gap-2 text-[15px] font-bold uppercase tracking-wide ${
                            isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'
                          }`}
                        >
                          <User size={18} /> Owner Private Contact
                        </h3>
                        {reportPub ? (
                          <InfoRow
                            label="Device"
                            value={`${reportPub.brand || ''} ${reportPub.model || ''}`.trim() || 'Unknown'}
                            icon={<Smartphone size={16} />}
                            isDark={isDark}
                          />
                        ) : null}
                        {reportPriv ? (
                          <>
                            <InfoRow label="Owner Name" value={reportPriv.ownerName} bold isDark={isDark} />
                            <InfoRow
                              label="Contact No."
                              value={reportPriv.contactNumber}
                              icon={<Phone size={16} />}
                              link={ownerPhoneClean ? `tel:${ownerPhoneClean}` : undefined}
                              isDark={isDark}
                            />
                            <InfoRow
                              label="WhatsApp No."
                              value={reportPriv.whatsappNumber}
                              icon={<MessageCircle size={16} className={isDark ? 'text-[#4ade80]' : 'text-[#15803d]'} />}
                              link={ownerWa && /^\d{10,15}$/.test(ownerWa) ? `https://wa.me/${ownerWa}` : undefined}
                              linkText="Open Chat"
                              whatsapp
                              isDark={isDark}
                            />
                            <InfoRow label="Owner Email" value={reportPriv.userEmail} isDark={isDark} />
                            <InfoRow label="City" value={reportPub?.city || reportPriv.address?.city} icon={<MapPin size={16} />} isDark={isDark} />
                          </>
                        ) : (
                          <p
                            className={`text-[15px] ${
                              isDark ? 'text-[#e2e8f0]' : 'text-[#334155]'
                            }`}
                          >
                            Owner private details not found for report {alert.reportId}.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* TABS CONTROLS */}
        <div
          className={`flex gap-3 overflow-x-auto pb-3 sticky top-20 z-20 scrollbar-hide py-3 border-b mx-[-1rem] px-4 ${
            isDark
              ? 'bg-[#0f172a] border-[#334155]'
              : 'bg-[#f1f5f9] border-[#cbd5e1]'
          }`}
        >
          {(['all', 'pending', 'verified', 'flagged'] as const).map((tab) => {
            const isActive = activeTab === tab;
            const dotColor =
              tab === 'verified'
                ? 'bg-[#22c55e]'
                : tab === 'flagged'
                  ? 'bg-[#ef4444]'
                  : tab === 'pending'
                    ? 'bg-[#f59e0b]'
                    : isActive
                      ? 'bg-[#ffffff]'
                      : isDark
                        ? 'bg-[#cbd5e1]'
                        : 'bg-[#475569]';
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 rounded-2xl text-[15px] font-bold capitalize transition-colors border shrink-0 flex items-center gap-2.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#0f766e] text-[#ffffff] border-[#0f766e] shadow-sm'
                    : isDark
                      ? 'bg-[#1e293b] text-[#e2e8f0] border-[#334155] hover:bg-[#263549]'
                      : 'bg-[#ffffff] text-[#0f172a] border-[#cbd5e1] hover:bg-[#e2e8f0]'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`} />
                {tab} ({stats[tab]})
              </button>
            );
          })}
        </div>

        {/* DELETE RESULT BANNER */}
        {deleteNotice && (
          <div
            role="status"
            className={`rounded-2xl border p-5 flex items-start justify-between gap-4 ${
              deleteNotice.type === 'success'
                ? isDark
                  ? 'bg-[#052e16] border-[#22c55e] text-[#f0fdf4]'
                  : 'bg-[#f0fdf4] border-[#15803d] text-[#14532d]'
                : isDark
                  ? 'bg-[#2a1517] border-[#ef4444] text-[#fef2f2]'
                  : 'bg-[#fef2f2] border-[#dc2626] text-[#991b1b]'
            }`}
          >
            <div className="flex items-start gap-3">
              {deleteNotice.type === 'success' ? (
                <CheckCircle2 className="shrink-0 mt-0.5" size={20} />
              ) : (
                <AlertTriangle className="shrink-0 mt-0.5" size={20} />
              )}
              <p className="text-[15px] font-semibold leading-relaxed break-words">
                {deleteNotice.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteNotice(null)}
              aria-label="Dismiss message"
              className={`p-1 rounded-lg cursor-pointer shrink-0 transition-colors ${
                deleteNotice.type === 'success'
                  ? isDark
                    ? 'hover:bg-[#14532d]'
                    : 'hover:bg-[#dcfce7]'
                  : isDark
                    ? 'hover:bg-[#450a0a]'
                    : 'hover:bg-[#fee2e2]'
              }`}
            >
              <X size={20} />
            </button>
          </div>
        )}

        {/* DETAILED LISTING */}
        <div className="space-y-6">
          {loading ? (
            <div
              className={`py-24 flex flex-col items-center justify-center rounded-3xl border ${
                isDark
                  ? 'bg-[#1e293b] border-[#334155]'
                  : 'bg-[#ffffff] border-[#cbd5e1]'
              }`}
            >
              <Loader2
                className={`animate-spin mb-5 ${
                  isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'
                }`}
                size={52}
              />
              <p
                className={`font-semibold text-[16px] ${
                  isDark ? 'text-[#e2e8f0]' : 'text-[#334155]'
                }`}
              >
                Scanning Registry Vault...
              </p>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div
              className={`py-24 text-center rounded-3xl border ${
                isDark
                  ? 'bg-[#1e293b] border-[#334155]'
                  : 'bg-[#ffffff] border-[#cbd5e1]'
              }`}
            >
              <p
                className={`text-[18px] font-semibold ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
                }`}
              >
                No results matched your search.
              </p>
            </div>
          ) : (
            filteredEntries.map((entry, idx) => (
              <AdminEntryCard 
                key={entry.id} 
                entry={entry} 
                idx={idx} 
                isDark={isDark}
                onStatusUpdate={handleStatusUpdate}
                onDelete={() => openDeleteModal(entry)}
                onEdit={() => setEditingEntry(entry)}
                formatDate={formatDate}
              />
            ))
          )}
        </div>
      </div>

      {/* EDIT MODAL */}
      <AnimatePresence>
        {editingEntry && (
          <EditModal 
            entry={editingEntry} 
            isDark={isDark}
            onClose={() => setEditingEntry(null)} 
            onSave={handleEditSave} 
          />
        )}
      </AnimatePresence>

      {/* PERMANENT DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteTarget && (
          <DeleteConfirmModal
            entry={deleteTarget}
            isDark={isDark}
            confirmText={deleteConfirmText}
            onConfirmTextChange={setDeleteConfirmText}
            isDeleting={isDeleting}
            error={deleteError}
            onCancel={closeDeleteModal}
            onConfirm={handleConfirmPermanentDelete}
          />
        )}
      </AnimatePresence>

      {/* SHOP ALERT DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteAlertTarget && (
          <DeleteShopAlertModal
            alert={deleteAlertTarget}
            isDark={isDark}
            isDeleting={isDeletingAlert}
            error={deleteAlertError}
            onCancel={closeDeleteShopAlertModal}
            onConfirm={handleConfirmDeleteShopAlert}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const EditModal = ({ entry, isDark, onClose, onSave }: any) => {
  const [formData, setFormData] = useState({ ...entry });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-[#0f172a]/75" 
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        className={`rounded-3xl w-full max-w-2xl border relative z-10 overflow-hidden shadow-2xl ${
          isDark
            ? 'bg-[#1e293b] border-[#475569] text-[#f8fafc]'
            : 'bg-[#ffffff] border-[#cbd5e1] text-[#0f172a]'
        }`}
      >
        <div
          className={`p-6 border-b flex items-center justify-between ${
            isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
          }`}
        >
          <h2
            className={`text-xl font-extrabold flex items-center gap-3 ${
              isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
            }`}
          >
            <Edit className={isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'} /> Edit Registry Entry
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              isDark
                ? 'text-[#cbd5e1] hover:bg-[#334155] hover:text-[#f8fafc]'
                : 'text-[#334155] hover:bg-[#e2e8f0] hover:text-[#0f172a]'
            }`}
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="p-6 sm:p-8 max-h-[70vh] overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <InputGroup label="Owner Name" name="ownerName" value={formData.ownerName} onChange={handleChange} isDark={isDark} />
            <InputGroup label="CNIC Number" name="nicNumber" value={formData.nicNumber} onChange={handleChange} isDark={isDark} />
            <InputGroup label="Contact Number" name="contactNumber" value={formData.contactNumber} onChange={handleChange} isDark={isDark} />
            <InputGroup label="WhatsApp Number" name="whatsappNumber" value={formData.whatsappNumber} onChange={handleChange} isDark={isDark} />
            <InputGroup label="Brand" name="brand" value={formData.brand} onChange={handleChange} isDark={isDark} />
            <InputGroup label="Model" name="model" value={formData.model} onChange={handleChange} isDark={isDark} />
            <InputGroup label="IMEI Number" name="imei" value={formData.imei} onChange={handleChange} isDark={isDark} />
            <InputGroup label="Color" name="color" value={formData.color} onChange={handleChange} isDark={isDark} />
            <InputGroup label="City" name="city" value={formData.city} onChange={handleChange} isDark={isDark} />
            <InputGroup label="Loss Location" name="lossLocation" value={formData.lossLocation} onChange={handleChange} isDark={isDark} />
            <div>
              <label
                className={`text-[15px] font-semibold mb-1.5 block ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
                }`}
              >
                Report Type
              </label>
              <select 
                name="reportType" 
                value={formData.reportType} 
                onChange={handleChange}
                className="w-full rounded-xl px-4 py-3 text-[15px] outline-none"
              >
                <option value="stolen">Stolen</option>
                <option value="lost">Lost</option>
              </select>
            </div>
            <div>
              <label
                className={`text-[15px] font-semibold mb-1.5 block ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
                }`}
              >
                Status
              </label>
              <select 
                name="status" 
                value={formData.status} 
                onChange={handleChange}
                className="w-full rounded-xl px-4 py-3 text-[15px] outline-none"
              >
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="flagged">Flagged</option>
              </select>
            </div>
          </div>
          <div>
            <label
              className={`text-[15px] font-semibold mb-1.5 block ${
                isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
              }`}
            >
              Description
            </label>
            <textarea 
              name="description" 
              value={formData.description} 
              onChange={handleChange}
              rows={4}
              className={`w-full border rounded-2xl px-4 py-3 text-[15px] focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/30 outline-none transition-all resize-none ${
                isDark
                  ? 'bg-[#0f172a] border-[#475569] text-[#f8fafc] placeholder:text-[#94a3b8]'
                  : 'bg-[#f8fafc] border-[#94a3b8] text-[#0f172a] placeholder:text-[#64748b]'
              }`}
            />
          </div>
        </div>

        <div
          className={`p-6 border-t flex flex-col sm:flex-row gap-3 ${
            isDark
              ? 'bg-[#0f172a] border-[#334155]'
              : 'bg-[#f8fafc] border-[#cbd5e1]'
          }`}
        >
          <button 
            onClick={() => onSave(formData)}
            className="flex-1 bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] py-3.5 px-6 rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Save size={18} /> Save Changes
          </button>
          <button 
            onClick={onClose}
            className={`px-8 py-3.5 rounded-2xl border font-bold text-[15px] transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#334155] border-[#475569] text-[#f8fafc] hover:bg-[#475569]'
                : 'bg-[#ffffff] border-[#94a3b8] text-[#0f172a] hover:bg-[#e2e8f0]'
            }`}
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const InputGroup = ({ label, name, value, onChange, isDark }: any) => (
  <div>
    <label
      className={`text-[15px] font-semibold mb-1.5 block ${
        isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
      }`}
    >
      {label}
    </label>
    <input 
      type="text" 
      name={name} 
      value={value} 
      onChange={onChange}
      className={`w-full border rounded-xl px-4 py-2.5 text-[15px] focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/30 outline-none transition-all ${
        isDark
          ? 'bg-[#0f172a] border-[#475569] text-[#f8fafc]'
          : 'bg-[#f8fafc] border-[#94a3b8] text-[#0f172a]'
      }`}
    />
  </div>
);

const AdminEntryCard = ({ entry, idx, isDark, onStatusUpdate, onDelete, onEdit, formatDate }: any) => {
  const cardBorder =
    entry.status === 'verified'
      ? isDark
        ? 'border-[#15803d]'
        : 'border-[#86efac]'
      : entry.status === 'flagged'
        ? isDark
          ? 'border-[#dc2626]'
          : 'border-[#fca5a5]'
        : entry.status === 'recovered'
          ? isDark
            ? 'border-[#2563eb]'
            : 'border-[#93c5fd]'
          : isDark
            ? 'border-[#334155]'
            : 'border-[#cbd5e1]';

  const headerBg =
    entry.status === 'verified'
      ? isDark
        ? 'bg-[#0c2618]'
        : 'bg-[#f0fdf4]'
      : entry.status === 'flagged'
        ? isDark
          ? 'bg-[#2a1517]'
          : 'bg-[#fef2f2]'
        : entry.status === 'recovered'
          ? isDark
            ? 'bg-[#11203d]'
            : 'bg-[#eff6ff]'
          : isDark
            ? 'bg-[#0f172a]'
            : 'bg-[#f8fafc]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(idx * 0.03, 0.3) }}
      className={`rounded-3xl border overflow-hidden transition-shadow ${cardBorder} ${
        isDark ? 'bg-[#1e293b] shadow-lg' : 'bg-[#ffffff] shadow-sm'
      }`}
    >
      {/* CARD HEADER */}
      <div
        className={`px-6 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 border-b ${headerBg} ${
          isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`px-3.5 py-1 rounded-full text-[15px] font-bold border ${
              entry.reportType === 'stolen'
                ? isDark
                  ? 'bg-[#450a0a] text-[#fca5a5] border-[#dc2626]'
                  : 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]'
                : isDark
                  ? 'bg-[#451a03] text-[#fde68a] border-[#d97706]'
                  : 'bg-[#fef3c7] text-[#92400e] border-[#fcd34d]'
            }`}
          >
            {entry.reportType === 'stolen' ? 'STOLEN Report' : 'LOST Report'}
          </span>
          <span
            className={`font-mono text-[15px] font-semibold ${
              isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
            }`}
          >
            ID: #{entry.id.slice(0, 8).toUpperCase()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div
            className={`flex items-center gap-2 text-[15px] font-medium ${
              isDark ? 'text-[#e2e8f0]' : 'text-[#334155]'
            }`}
          >
            <Calendar size={16} className={isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'} />
            Registered: {formatDate(entry.createdAt)}
          </div>
          <span
            className={`px-4 py-1 rounded-xl text-[15px] font-bold uppercase tracking-wide border ${getStatusBadgeClass(
              entry.status
            )}`}
          >
            {entry.status}
          </span>
        </div>
      </div>

      {/* CARD CONTENT */}
      <div className="p-6 sm:p-8">
        {/* Profile Section */}
        {isSafeHttpsUrl(entry.selfieImageUrl) && (
          <div
            className={`flex flex-wrap items-center gap-4 mb-8 p-4 rounded-2xl border w-fit pr-6 ${
              isDark
                ? 'bg-[#0f172a] border-[#334155]'
                : 'bg-[#f8fafc] border-[#cbd5e1]'
            }`}
          >
            <a
              href={entry.selfieImageUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="View full-size selfie"
              className="shrink-0"
            >
              <img
                src={entry.selfieImageUrl + '?w=200&q=auto&f=auto'}
                loading="lazy"
                alt="Owner"
                className={`w-[76px] h-[76px] rounded-full object-cover border-2 ${
                  isDark ? 'border-[#5eead4]' : 'border-[#0f766e]'
                }`}
              />
            </a>
            <div className="space-y-1">
              <div
                className={`font-display font-bold text-xl ${
                  isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
                }`}
              >
                {entry.ownerName}
              </div>
              <div
                className={`text-[15px] font-medium ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
                }`}
              >
                {entry.city} &bull; {formatDate(entry.createdAt)}
              </div>
              <a
                href={entry.selfieImageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 text-[15px] font-bold underline underline-offset-4 ${
                  isDark ? 'text-[#5eead4] hover:text-[#99f6e4]' : 'text-[#0f766e] hover:text-[#115e59]'
                }`}
              >
                <Eye size={15} /> View Full Selfie
              </a>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT: OWNER INFO */}
          <div className="lg:col-span-4 space-y-5">
            <div
              className={`flex items-center gap-2.5 pb-2 border-b ${
                isDark
                  ? 'text-[#5eead4] border-[#334155]'
                  : 'text-[#0f766e] border-[#cbd5e1]'
              }`}
            >
              <User size={19} />
              <h4 className="text-[15px] font-bold uppercase tracking-wide">Owner Information</h4>
            </div>
            <div className="space-y-4">
              <InfoRow label="Full Name" value={entry.ownerName} bold isDark={isDark} />
              <InfoRow label="CNIC Number" value={entry.nicNumber || 'Not Provided'} icon={<Hash size={16} />} isDark={isDark} />
              <InfoRow
                label="Contact No."
                value={entry.contactNumber}
                icon={<Phone size={16} />}
                link={entry.contactNumber ? `tel:${entry.contactNumber}` : undefined}
                isDark={isDark}
              />
              <InfoRow 
                label="WhatsApp No." 
                value={entry.whatsappNumber} 
                icon={<MessageCircle size={16} className={isDark ? 'text-[#4ade80]' : 'text-[#15803d]'} />} 
                link={entry.whatsappNumber ? `https://wa.me/${formatWhatsAppNumber(entry.whatsappNumber)}` : undefined}
                linkText="Open Chat"
                whatsapp
                isDark={isDark}
              />
              <InfoRow label="City & Area" value={`${entry.city}`} icon={<MapPin size={16} />} isDark={isDark} />
            </div>
          </div>

          {/* MIDDLE: DEVICE INFO */}
          <div
            className={`lg:col-span-4 space-y-5 lg:border-x lg:px-8 ${
              isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
            }`}
          >
            <div
              className={`flex items-center gap-2.5 pb-2 border-b ${
                isDark
                  ? 'text-[#5eead4] border-[#334155]'
                  : 'text-[#0f766e] border-[#cbd5e1]'
              }`}
            >
              <Smartphone size={19} />
              <h4 className="text-[15px] font-bold uppercase tracking-wide">Device Details</h4>
            </div>
            <div className="space-y-4">
              <div
                className={`p-4 rounded-2xl border ${
                  isDark
                    ? 'bg-[#0f172a] border-[#334155]'
                    : 'bg-[#f8fafc] border-[#cbd5e1]'
                }`}
              >
                <div
                  className={`text-[15px] font-semibold mb-1 ${
                    isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                  }`}
                >
                  Make &amp; Model
                </div>
                <div
                  className={`text-2xl font-extrabold tracking-tight ${
                    isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
                  }`}
                >
                  {entry.brand} {entry.model}
                </div>
                <div
                  className={`text-[15px] font-bold mt-1 ${
                    isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'
                  }`}
                >
                  {entry.color || 'No Color Specified'}
                </div>
              </div>
              <InfoRow label="IMEI Number" value={entry.imei} highlight isDark={isDark} />
              <InfoRow label="Loss Location" value={entry.lossLocation} isDark={isDark} />
              <InfoRow label="Loss Date/Time" value={formatDate(entry.lossDateTime)} isDark={isDark} />
            </div>
          </div>

          {/* RIGHT: VISUAL VERIFICATION */}
          <div className="lg:col-span-4 space-y-5">
            <div
              className={`flex items-center gap-2.5 pb-2 border-b ${
                isDark
                  ? 'text-[#5eead4] border-[#334155]'
                  : 'text-[#0f766e] border-[#cbd5e1]'
              }`}
            >
              <Eye size={19} />
              <h4 className="text-[15px] font-bold uppercase tracking-wide">Visual Evidence</h4>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <MediaBlock label="ID/Box Proof" src={entry.proofImageUrl} isDark={isDark} />
            </div>
            {entry.description && (
              <div
                className={`pt-4 border-t ${
                  isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
                }`}
              >
                <div
                  className={`text-[15px] font-semibold mb-1.5 ${
                    isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                  }`}
                >
                  Detailed Narrative
                </div>
                <p
                  className={`text-[15px] leading-relaxed ${
                    isDark ? 'text-[#e2e8f0]' : 'text-[#1e293b]'
                  }`}
                >
                  &ldquo;{entry.description}&rdquo;
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CARD ACTIONS */}
      <div
        className={`px-6 sm:px-8 py-5 border-t flex flex-wrap items-center justify-between gap-4 ${
          isDark
            ? 'bg-[#0f172a] border-[#334155]'
            : 'bg-[#f8fafc] border-[#cbd5e1]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`text-[15px] font-bold ${
              isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
            }`}
          >
            Actions:
          </span>
          <ActionButton 
            label={entry.status === 'verified' ? 'Verified' : 'Verify'} 
            icon={<CheckCircle2 size={18} />} 
            active={entry.status === 'verified'}
            variant="verify"
            isDark={isDark}
            onClick={() => onStatusUpdate(entry.id, 'verified')}
          />
          <ActionButton 
            label={entry.status === 'flagged' ? 'Flagged' : 'Flag'} 
            icon={<AlertTriangle size={18} />} 
            active={entry.status === 'flagged'}
            variant="flag"
            isDark={isDark}
            onClick={() => onStatusUpdate(entry.id, 'flagged')}
          />
          <ActionButton 
            label="Edit Details" 
            icon={<Edit size={18} />} 
            active={false}
            variant="edit"
            isDark={isDark}
            onClick={onEdit}
          />
        </div>
        
        <button 
          type="button"
          onClick={onDelete}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-[#ffffff] transition-colors text-[15px] font-bold cursor-pointer"
        >
          <Trash2 size={18} />
          Permanently Delete
        </button>
      </div>
    </motion.div>
  );
};

const DeleteConfirmModal: React.FC<{
  entry: any;
  isDark: boolean;
  confirmText: string;
  onConfirmTextChange: (val: string) => void;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({
  entry,
  isDark,
  confirmText,
  onConfirmTextChange,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}) => {
  const modelLabel = `${entry.brand || ''} ${entry.model || ''}`.trim() || 'Unknown Model';
  const imeiLabel = entry.imei || 'N/A';
  const isConfirmed = confirmText === 'DELETE';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDeleting, onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (!isDeleting) onCancel();
        }}
        className="absolute inset-0 bg-[#0f172a]/75"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        className={`relative z-10 w-full max-w-lg rounded-3xl border overflow-hidden shadow-2xl ${
          isDark
            ? 'bg-[#1e293b] border-[#dc2626] text-[#f8fafc]'
            : 'bg-[#ffffff] border-[#dc2626] text-[#0f172a]'
        }`}
      >
        <div
          className={`p-6 border-b flex items-center justify-between gap-4 ${
            isDark
              ? 'bg-[#2a1517] border-[#7f1d1d]'
              : 'bg-[#fef2f2] border-[#fca5a5]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#dc2626] p-2.5 text-[#ffffff]">
              <Trash2 size={22} />
            </div>
            <h2
              id="delete-modal-title"
              className={`text-xl font-extrabold ${
                isDark ? 'text-[#fef2f2]' : 'text-[#991b1b]'
              }`}
            >
              Permanently Delete Entry
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close confirmation"
            className={`p-2 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed ${
              isDark
                ? 'text-[#fca5a5] hover:bg-[#450a0a]'
                : 'text-[#991b1b] hover:bg-[#fee2e2]'
            }`}
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              isDark
                ? 'bg-[#0f172a] border-[#334155]'
                : 'bg-[#f8fafc] border-[#cbd5e1]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[15px] font-semibold ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                }`}
              >
                Model
              </span>
              <span
                className={`text-[16px] font-extrabold ${
                  isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
                }`}
              >
                {modelLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[15px] font-semibold ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                }`}
              >
                IMEI
              </span>
              <span
                className={`font-mono text-[15px] font-bold ${
                  isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'
                }`}
              >
                {imeiLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[15px] font-semibold ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                }`}
              >
                Status
              </span>
              <span
                className={`px-3 py-0.5 rounded-lg text-[15px] font-bold uppercase border ${getStatusBadgeClass(
                  entry.status
                )}`}
              >
                {entry.status || 'unknown'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[15px] font-semibold ${
                  isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
                }`}
              >
                Entry ID
              </span>
              <span
                className={`font-mono text-[15px] font-semibold ${
                  isDark ? 'text-[#e2e8f0]' : 'text-[#334155]'
                }`}
              >
                {entry.id}
              </span>
            </div>
          </div>

          <p
            className={`text-[15px] leading-relaxed ${
              isDark ? 'text-[#e2e8f0]' : 'text-[#334155]'
            }`}
          >
            This action cannot be undone. It will permanently delete the{' '}
            <strong>phones</strong> and <strong>phonePrivate</strong> documents along with all related{' '}
            <strong>recoveries</strong>, <strong>reports</strong>, <strong>flagged</strong>,{' '}
            <strong>shopAlerts</strong>, <strong>trash</strong>,{' '}
            <strong>phones_legacy_backup</strong>, and <strong>recoveries_legacy_backup</strong>{' '}
            records for this entry.
          </p>

          <div>
            <label
              htmlFor="confirm-delete-input"
              className={`block text-[15px] font-bold mb-2 ${
                isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
              }`}
            >
              Type{' '}
              <span
                className={`font-mono ${
                  isDark ? 'text-[#f87171]' : 'text-[#dc2626]'
                }`}
              >
                DELETE
              </span>{' '}
              to confirm:
            </label>
            <input
              id="confirm-delete-input"
              type="text"
              autoFocus
              autoComplete="off"
              disabled={isDeleting}
              value={confirmText}
              onChange={(e) => onConfirmTextChange(e.target.value)}
              placeholder="Type DELETE"
              className={`w-full border rounded-xl px-4 py-3 text-[15px] font-mono font-bold outline-none focus:ring-2 focus:ring-[#dc2626] ${
                isDark
                  ? 'bg-[#0f172a] border-[#475569] text-[#f8fafc] placeholder:text-[#94a3b8]'
                  : 'bg-[#ffffff] border-[#94a3b8] text-[#0f172a] placeholder:text-[#64748b]'
              }`}
            />
          </div>

          {error && (
            <div
              role="alert"
              className={`rounded-xl border p-4 text-[15px] font-semibold leading-relaxed break-words ${
                isDark
                  ? 'bg-[#2a1517] border-[#ef4444] text-[#fef2f2]'
                  : 'bg-[#fef2f2] border-[#dc2626] text-[#991b1b]'
              }`}
            >
              {error}
            </div>
          )}
        </div>

        <div
          className={`p-6 border-t flex flex-col sm:flex-row gap-3 ${
            isDark
              ? 'bg-[#0f172a] border-[#334155]'
              : 'bg-[#f8fafc] border-[#cbd5e1]'
          }`}
        >
          <button
            type="button"
            onClick={onConfirm}
            disabled={!isConfirmed || isDeleting}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-[15px] font-bold transition-colors ${
              !isConfirmed || isDeleting
                ? isDark
                  ? 'bg-[#334155] border border-[#475569] text-[#cbd5e1] cursor-not-allowed'
                  : 'bg-[#e2e8f0] border border-[#94a3b8] text-[#334155] cursor-not-allowed'
                : 'bg-[#dc2626] hover:bg-[#b91c1c] text-[#ffffff] cursor-pointer'
            }`}
          >
            {isDeleting ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Trash2 size={18} />
            )}
            {isDeleting ? 'Deleting...' : 'Permanently Delete'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className={`px-8 py-3.5 rounded-2xl border font-bold text-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed ${
              isDark
                ? 'bg-[#334155] border-[#475569] text-[#f8fafc] hover:bg-[#475569]'
                : 'bg-[#ffffff] border-[#94a3b8] text-[#0f172a] hover:bg-[#e2e8f0]'
            }`}
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const DeleteShopAlertModal: React.FC<{
  alert: any;
  isDark: boolean;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ alert, isDark, isDeleting, error, onCancel, onConfirm }) => {
  const isPending = alert.status === 'pending';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDeleting, onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-alert-modal-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (!isDeleting) onCancel();
        }}
        className="absolute inset-0 bg-[#0f172a]/75"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        className={`relative z-10 w-full max-w-md rounded-3xl border overflow-hidden shadow-2xl ${
          isDark
            ? 'bg-[#1e293b] border-[#dc2626] text-[#f8fafc]'
            : 'bg-[#ffffff] border-[#dc2626] text-[#0f172a]'
        }`}
      >
        <div
          className={`p-6 border-b flex items-center justify-between gap-4 ${
            isDark
              ? 'bg-[#2a1517] border-[#7f1d1d]'
              : 'bg-[#fef2f2] border-[#fca5a5]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#dc2626] p-2.5 text-[#ffffff]">
              <Trash2 size={20} />
            </div>
            <h2
              id="delete-alert-modal-title"
              className={`text-xl font-extrabold ${
                isDark ? 'text-[#fef2f2]' : 'text-[#991b1b]'
              }`}
            >
              Delete Shop Alert
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close confirmation"
            className={`p-2 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed ${
              isDark
                ? 'text-[#fca5a5] hover:bg-[#450a0a]'
                : 'text-[#991b1b] hover:bg-[#fee2e2]'
            }`}
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              isDark
                ? 'bg-[#0f172a] border-[#334155]'
                : 'bg-[#f8fafc] border-[#cbd5e1]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[15px] font-semibold ${isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'}`}>
                Shop Name
              </span>
              <span className={`text-[15px] font-bold ${isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'}`}>
                {alert.shopName || 'N/A'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[15px] font-semibold ${isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'}`}>
                Contact Person
              </span>
              <span className={`text-[15px] font-semibold ${isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'}`}>
                {alert.contactPerson || 'N/A'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[15px] font-semibold ${isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'}`}>
                IMEI
              </span>
              <span className={`font-mono text-[15px] font-bold ${isDark ? 'text-[#5eead4]' : 'text-[#0f766e]'}`}>
                {alert.imei || 'N/A'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[15px] font-semibold ${isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'}`}>
                Status
              </span>
              <span
                className={`rounded-full px-3 py-0.5 text-[15px] font-bold border ${
                  isPending
                    ? 'bg-[#b45309] text-[#ffffff] border-[#b45309]'
                    : 'bg-[#0f766e] text-[#ffffff] border-[#0f766e]'
                }`}
              >
                {isPending ? 'PENDING' : 'HANDLED'}
              </span>
            </div>
          </div>

          <p className={`text-[15px] leading-relaxed ${isDark ? 'text-[#e2e8f0]' : 'text-[#334155]'}`}>
            Are you sure you want to delete this shop alert? Only this{' '}
            <strong>shopAlerts</strong> document will be deleted; the linked phone report will not be affected.
          </p>

          {error && (
            <div
              role="alert"
              className={`rounded-xl border p-4 text-[15px] font-semibold leading-relaxed break-words ${
                isDark
                  ? 'bg-[#2a1517] border-[#ef4444] text-[#fef2f2]'
                  : 'bg-[#fef2f2] border-[#dc2626] text-[#991b1b]'
              }`}
            >
              {error}
            </div>
          )}
        </div>

        <div
          className={`p-6 border-t flex flex-col sm:flex-row gap-3 ${
            isDark
              ? 'bg-[#0f172a] border-[#334155]'
              : 'bg-[#f8fafc] border-[#cbd5e1]'
          }`}
        >
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] text-[#ffffff] text-[15px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-[#475569]"
          >
            {isDeleting ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Trash2 size={18} />
            )}
            {isDeleting ? 'Deleting...' : 'Delete Alert'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className={`px-8 py-3.5 rounded-2xl border font-bold text-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed ${
              isDark
                ? 'bg-[#334155] border-[#475569] text-[#f8fafc] hover:bg-[#475569]'
                : 'bg-[#ffffff] border-[#94a3b8] text-[#0f172a] hover:bg-[#e2e8f0]'
            }`}
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const InfoRow = ({ label, value, icon, link, linkText, bold, highlight, whatsapp, isDark }: any) => (
  <div className="flex flex-col gap-0.5">
    <span
      className={`text-[15px] font-semibold ${
        isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
      }`}
    >
      {label}
    </span>
    <div className="flex flex-wrap items-center gap-2.5">
      {icon && (
        <span className={isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'}>
          {icon}
        </span>
      )}
      <span
        className={`break-all ${bold ? 'font-bold text-[17px]' : 'font-semibold text-[15px]'} ${
          highlight
            ? isDark
              ? 'text-[#5eead4] font-mono bg-[#112a2e] px-2.5 py-1 rounded-lg border border-[#0f766e]'
              : 'text-[#0f766e] font-mono bg-[#ccfbf1] px-2.5 py-1 rounded-lg border border-[#0f766e]'
            : isDark
              ? 'text-[#f8fafc]'
              : 'text-[#0f172a]'
        }`}
      >
        {value || '---'}
      </span>
      {link && (
        <a 
          href={link} 
          target="_blank" 
          rel="noopener noreferrer" 
          className={`px-3 py-1 rounded-lg text-[15px] font-bold transition-colors inline-flex items-center gap-1.5 ${
            whatsapp
              ? 'bg-[#15803d] hover:bg-[#166534] text-[#ffffff]'
              : 'bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff]'
          }`}
        >
          <ExternalLink size={14} />
          {linkText || 'Open'}
        </a>
      )}
    </div>
  </div>
);

const MediaBlock = ({ label, src, circular, isDark }: any) => {
  const isMissing = !isSafeHttpsUrl(src);
  
  return (
    <div className="space-y-3">
      <div
        className={`aspect-square w-full rounded-2xl border overflow-hidden ${
          isDark
            ? 'border-[#334155] bg-[#0f172a]'
            : 'border-[#cbd5e1] bg-[#f8fafc]'
        } ${circular ? 'rounded-full' : ''}`}
      >
        {isMissing ? (
          <div
            className={`w-full h-full flex flex-col items-center justify-center text-center p-4 ${
              isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
            }`}
          >
            <Smartphone size={36} />
            <span className="text-[15px] font-semibold mt-2">No Image</span>
          </div>
        ) : (
          <a href={src} target="_blank" rel="noreferrer" className="block w-full h-full">
            <img 
              src={src + (circular ? '?w=400&q=auto' : '?w=800&q=auto')} 
              alt={label} 
              className="w-full h-full object-cover" 
            />
          </a>
        )}
      </div>
      <div className="text-center space-y-2.5">
        <span
          className={`block text-[15px] font-semibold ${
            isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
          }`}
        >
          {label}
        </span>
        {!isMissing && (
          <div className="flex flex-col gap-2">
            <a 
              href={src} 
              target="_blank" 
              rel="noreferrer" 
              className="bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] px-4 py-2.5 rounded-xl text-[15px] font-bold transition-colors flex items-center justify-center gap-2"
            >
              <Download size={16} /> Download Photo
            </a>
            <a 
              href={src} 
              target="_blank" 
              rel="noreferrer" 
              className={`text-[15px] font-semibold underline underline-offset-4 transition-colors ${
                isDark
                  ? 'text-[#5eead4] hover:text-[#99f6e4]'
                  : 'text-[#0f766e] hover:text-[#115e59]'
              }`}
            >
              Full Size View
            </a>
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard: React.FC<{
  title: string;
  value: number;
  icon: React.ReactElement<{ size?: number }>;
  variant: 'neutral' | 'pending' | 'verified' | 'flagged';
  isDark: boolean;
  delay: number;
}> = ({ title, value, icon, variant, isDark, delay }) => {
  const styles = {
    neutral: isDark
      ? { card: 'bg-[#1e293b] border-[#334155]', iconBox: 'bg-[#0f172a] border-[#475569] text-[#5eead4]' }
      : { card: 'bg-[#ffffff] border-[#cbd5e1]', iconBox: 'bg-[#f1f5f9] border-[#cbd5e1] text-[#0f766e]' },
    pending: isDark
      ? { card: 'bg-[#1e293b] border-[#d97706]', iconBox: 'bg-[#b45309] border-[#b45309] text-[#ffffff]' }
      : { card: 'bg-[#ffffff] border-[#f59e0b]', iconBox: 'bg-[#b45309] border-[#b45309] text-[#ffffff]' },
    verified: isDark
      ? { card: 'bg-[#1e293b] border-[#15803d]', iconBox: 'bg-[#15803d] border-[#15803d] text-[#ffffff]' }
      : { card: 'bg-[#ffffff] border-[#86efac]', iconBox: 'bg-[#15803d] border-[#15803d] text-[#ffffff]' },
    flagged: isDark
      ? { card: 'bg-[#1e293b] border-[#dc2626]', iconBox: 'bg-[#dc2626] border-[#dc2626] text-[#ffffff]' }
      : { card: 'bg-[#ffffff] border-[#fca5a5]', iconBox: 'bg-[#dc2626] border-[#dc2626] text-[#ffffff]' },
  }[variant];

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay }}
      className={`p-6 rounded-3xl border shadow-sm ${styles.card}`}
    >
      <div className={`p-3 rounded-2xl w-fit mb-4 border ${styles.iconBox}`}>
        {React.cloneElement(icon, { size: 22 })}
      </div>
      <div
        className={`text-4xl font-extrabold mb-1 tracking-tight tabular-nums ${
          isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
        }`}
      >
        {value}
      </div>
      <div
        className={`text-[15px] font-bold ${
          isDark ? 'text-[#cbd5e1]' : 'text-[#334155]'
        }`}
      >
        {title}
      </div>
    </motion.div>
  );
};

const ActionButton = ({
  label,
  icon,
  active,
  variant,
  isDark,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  variant: 'verify' | 'flag' | 'edit';
  isDark: boolean;
  onClick: () => void;
}) => {
  let cls = '';
  if (active) {
    cls =
      variant === 'verify'
        ? isDark
          ? 'bg-[#052e16] text-[#86efac] border-[#22c55e] cursor-default'
          : 'bg-[#dcfce7] text-[#14532d] border-[#15803d] cursor-default'
        : isDark
          ? 'bg-[#450a0a] text-[#fca5a5] border-[#ef4444] cursor-default'
          : 'bg-[#fee2e2] text-[#991b1b] border-[#dc2626] cursor-default';
  } else if (variant === 'verify') {
    cls = 'bg-[#15803d] hover:bg-[#166534] text-[#ffffff] border-[#15803d] cursor-pointer';
  } else if (variant === 'flag') {
    cls = 'bg-[#b45309] hover:bg-[#92400e] text-[#ffffff] border-[#b45309] cursor-pointer';
  } else {
    cls = 'bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] border-[#0f766e] cursor-pointer';
  }

  return (
    <button 
      onClick={onClick}
      disabled={active}
      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-colors text-[15px] font-bold border ${cls}`}
    >
      {icon}
      {label}
    </button>
  );
};

export default AdminPage;
