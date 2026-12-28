import React, { useState, useCallback, useEffect } from 'react';
import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  PUBLIC_PHONE_PII_FIELDS,
  isVerifiedAdmin,
  sanitizeOptionalHttpsUrl,
} from '../lib/security';
import { Database, ShieldAlert, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

interface MigrationStats {
  totalPhones: number;
  phonesWithPii: number;
  backupPhones: number;
  privatePhones: number;
  recoveriesWithOwnerName: number;
  backupRecoveries: number;
}

const VALID_REPORT_TYPES = ['stolen', 'lost'];
const VALID_HAS_POLICE = ['yes', 'no'];
const VALID_PROOF_TYPES = ['police_report', 'box_image', 'purchase_slip'];
const VALID_STATUSES = ['pending', 'verified', 'flagged', 'recovered'];

function hasLegacyPii(data: Record<string, any>): boolean {
  return PUBLIC_PHONE_PII_FIELDS.some((field) => field in data);
}

function buildPrivatePayload(id: string, data: Record<string, any>) {
  const addr = data.address && typeof data.address === 'object' ? data.address : {};
  const city = String(addr.city || data.city || '').slice(0, 80);

  return {
    userId: String(data.userId || '').slice(0, 128),
    userEmail: String(data.userEmail || '').slice(0, 200),
    ownerName: String(data.ownerName || 'Unknown').slice(0, 100),
    nicNumber: String(data.nicNumber || '').slice(0, 30),
    address: {
      street: String(addr.street || '').slice(0, 200),
      town: String(addr.town || '').slice(0, 100),
      city,
    },
    contactNumber: String(data.contactNumber || '').slice(0, 25),
    whatsappNumber: String(data.whatsappNumber || '').slice(0, 25),
    selfieImageUrl: sanitizeOptionalHttpsUrl(data.selfieImageUrl),
    proofImageUrl: sanitizeOptionalHttpsUrl(data.proofImageUrl),
    createdAt: data.createdAt || serverTimestamp(),
    ...(data.updatedAt ? { updatedAt: data.updatedAt } : {}),
  };
}

function buildCleanPublicPhonePayload(data: Record<string, any>) {
  const addr = data.address && typeof data.address === 'object' ? data.address : {};
  const imeiDigits = String(data.imei || '').replace(/\D/g, '');
  const imei2Digits = String(data.imei2 || '').replace(/\D/g, '');
  const reportType = VALID_REPORT_TYPES.includes(data.reportType) ? data.reportType : 'stolen';
  const hasPoliceReport = VALID_HAS_POLICE.includes(data.hasPoliceReport) ? data.hasPoliceReport : 'no';
  const proofType = VALID_PROOF_TYPES.includes(data.proofType) ? data.proofType : 'box_image';
  const status = VALID_STATUSES.includes(data.status) ? data.status : 'pending';

  const clean: Record<string, any> = {
    userId: String(data.userId || '').slice(0, 128),
    brand: String(data.brand || 'Unknown').slice(0, 60),
    model: String(data.model || '').slice(0, 100),
    color: String(data.color || '').slice(0, 50),
    city: String(data.city || addr.city || 'Unknown').slice(0, 80),
    imei: imeiDigits.length === 15 ? imeiDigits : String(data.imei || '').slice(0, 15),
    imei2: imei2Digits.length === 15 ? imei2Digits : '',
    reportType,
    lossDateTime: String(data.lossDateTime || '').slice(0, 64),
    lossLocation: String(data.lossLocation || '').slice(0, 200),
    description: String(data.description || '').slice(0, 2000),
    hasPoliceReport,
    proofType,
    status,
    verified: typeof data.verified === 'boolean' ? data.verified : status === 'verified',
    createdAt: data.createdAt || serverTimestamp(),
  };

  if (data.updatedAt) clean.updatedAt = data.updatedAt;
  if (data.recoveredAt) clean.recoveredAt = data.recoveredAt;
  if (typeof data.foundBy === 'string' && data.foundBy) clean.foundBy = data.foundBy.slice(0, 100);
  if (typeof data.finderCity === 'string' && data.finderCity) clean.finderCity = data.finderCity.slice(0, 100);
  if (typeof data.recoveryNote === 'string') clean.recoveryNote = data.recoveryNote.slice(0, 1000);

  return clean;
}

const MigrationPanel: React.FC<{ onComplete?: () => void }> = ({ onComplete }) => {
  const { currentUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isAdmin = isVerifiedAdmin(currentUser);
  const [expanded, setExpanded] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [runningStep, setRunningStep] = useState<'backup' | 'strip' | null>(null);
  const [confirmStrip, setConfirmStrip] = useState(false);
  const [stats, setStats] = useState<MigrationStats | null>(null);
  const [log, setLog] = useState<string[]>([]);

  const appendLog = (line: string) => setLog((prev) => [...prev.slice(-30), line]);

  const scanStats = useCallback(async () => {
    if (!isAdmin) return;
    setScanning(true);
    try {
      const [phonesSnap, backupPhonesSnap, privateSnap, recSnap, backupRecSnap] = await Promise.all([
        getDocs(collection(db, 'phones')),
        getDocs(collection(db, 'phones_legacy_backup')),
        getDocs(collection(db, 'phonePrivate')),
        getDocs(collection(db, 'recoveries')),
        getDocs(collection(db, 'recoveries_legacy_backup')),
      ]);

      const phonesWithPii = phonesSnap.docs.filter((d) => hasLegacyPii(d.data())).length;
      const recoveriesWithOwnerName = recSnap.docs.filter((d) => 'ownerName' in d.data()).length;

      setStats({
        totalPhones: phonesSnap.size,
        phonesWithPii,
        backupPhones: backupPhonesSnap.size,
        privatePhones: privateSnap.size,
        recoveriesWithOwnerName,
        backupRecoveries: backupRecSnap.size,
      });
    } catch (err: any) {
      console.error('Migration scan failed:', err);
      toast.error('Scan failed: ' + (err?.message || 'Permission error'));
    } finally {
      setScanning(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (expanded && isAdmin && !stats) {
      scanStats();
    }
  }, [expanded, isAdmin, stats, scanStats]);

  if (!isAdmin) return null;

  const runStep1BackupAndCopy = async () => {
    if (!isAdmin || runningStep) return;
    setRunningStep('backup');
    setLog([]);
    const t = toast.loading('Step 1: Backing up & copying PII to phonePrivate...');

    try {
      const phonesSnap = await getDocs(collection(db, 'phones'));
      let backedUp = 0;
      let copiedPrivate = 0;
      let skipped = 0;

      for (const phoneDoc of phonesSnap.docs) {
        const data = phoneDoc.data();
        const id = phoneDoc.id;

        if (!hasLegacyPii(data)) {
          skipped++;
          continue;
        }

        const backupRef = doc(db, 'phones_legacy_backup', id);
        const backupSnap = await getDoc(backupRef);
        if (!backupSnap.exists()) {
          await setDoc(backupRef, {
            ...data,
            _backedUpAt: serverTimestamp(),
          });
          backedUp++;
        }

        const privateRef = doc(db, 'phonePrivate', id);
        const privateSnap = await getDoc(privateRef);
        if (!privateSnap.exists()) {
          await setDoc(privateRef, buildPrivatePayload(id, data));
          copiedPrivate++;
        }
      }

      const recSnap = await getDocs(collection(db, 'recoveries'));
      let recBackedUp = 0;
      for (const recDoc of recSnap.docs) {
        const data = recDoc.data();
        if (!('ownerName' in data)) continue;
        const recBackupRef = doc(db, 'recoveries_legacy_backup', recDoc.id);
        const recBackupSnap = await getDoc(recBackupRef);
        if (!recBackupSnap.exists()) {
          await setDoc(recBackupRef, {
            ...data,
            _backedUpAt: serverTimestamp(),
          });
          recBackedUp++;
        }
      }

      appendLog(
        `Step 1 complete: ${backedUp} phones backed up, ${copiedPrivate} copied to phonePrivate, ${skipped} already clean, ${recBackedUp} recoveries backed up.`
      );
      toast.success('Step 1 complete! Old data is untouched.', { id: t });
      await scanStats();
      onComplete?.();
    } catch (err: any) {
      console.error('Migration Step 1 error:', err);
      appendLog(`Error: ${err?.message || String(err)}`);
      toast.error('Step 1 failed: ' + (err?.message || 'Check console'), { id: t });
    } finally {
      setRunningStep(null);
    }
  };

  const runStep2StripPublicPii = async () => {
    if (!isAdmin || runningStep || !confirmStrip) return;
    setRunningStep('strip');
    const t = toast.loading('Step 2: Removing PII from public phones & recoveries...');

    try {
      const phonesSnap = await getDocs(collection(db, 'phones'));
      let strippedPhones = 0;
      let skippedPhones = 0;

      for (const phoneDoc of phonesSnap.docs) {
        const data = phoneDoc.data();
        const id = phoneDoc.id;

        if (!hasLegacyPii(data)) continue;

        const [backupSnap, privateSnap] = await Promise.all([
          getDoc(doc(db, 'phones_legacy_backup', id)),
          getDoc(doc(db, 'phonePrivate', id)),
        ]);

        if (!backupSnap.exists() || !privateSnap.exists()) {
          skippedPhones++;
          appendLog(`Skipped phones/${id} — missing backup or phonePrivate copy.`);
          continue;
        }

        const cleanPublic = buildCleanPublicPhonePayload(data);
        await setDoc(doc(db, 'phones', id), cleanPublic);
        strippedPhones++;
      }

      const recSnap = await getDocs(collection(db, 'recoveries'));
      let strippedRecoveries = 0;
      let skippedRecoveries = 0;

      for (const recDoc of recSnap.docs) {
        const data = recDoc.data();
        if (!('ownerName' in data)) continue;

        const recBackupSnap = await getDoc(doc(db, 'recoveries_legacy_backup', recDoc.id));
        if (!recBackupSnap.exists()) {
          skippedRecoveries++;
          appendLog(`Skipped recoveries/${recDoc.id} — missing backup.`);
          continue;
        }

        const { ownerName: _removed, ...rest } = data;
        await setDoc(doc(db, 'recoveries', recDoc.id), {
          phoneId: String(rest.phoneId || recDoc.id),
          ownerId: String(rest.ownerId || ''),
          brand: String(rest.brand || 'Unknown').slice(0, 60),
          model: String(rest.model || '').slice(0, 100),
          city: String(rest.city || 'Unknown').slice(0, 80),
          foundBy: String(rest.foundBy || 'Unknown').slice(0, 100),
          finderCity: String(rest.finderCity || 'Unknown').slice(0, 100),
          recoveryNote: String(rest.recoveryNote || '').slice(0, 1000),
          recoveredAt: rest.recoveredAt || serverTimestamp(),
        });
        strippedRecoveries++;
      }

      appendLog(
        `Step 2 complete: ${strippedPhones} phones cleaned (${skippedPhones} skipped), ${strippedRecoveries} recoveries cleaned (${skippedRecoveries} skipped). Backups remain untouched.`
      );
      toast.success('Step 2 complete! Backups are preserved.', { id: t });
      setConfirmStrip(false);
      await scanStats();
      onComplete?.();
    } catch (err: any) {
      console.error('Migration Step 2 error:', err);
      appendLog(`Error: ${err?.message || String(err)}`);
      toast.error('Step 2 failed: ' + (err?.message || 'Check console'), { id: t });
    } finally {
      setRunningStep(null);
    }
  };

  return (
    <div
      className={`rounded-3xl border overflow-hidden ${
        isDark
          ? 'bg-[#1e293b] border-[#334155] shadow-lg'
          : 'bg-[#ffffff] border-[#cbd5e1] shadow-sm'
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={`w-full px-6 sm:px-8 py-5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
          isDark ? 'hover:bg-[#263549]' : 'hover:bg-[#f8fafc]'
        }`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`shrink-0 rounded-2xl p-3 border ${
              isDark
                ? 'bg-[#271f14] border-[#b45309] text-[#fcd34d]'
                : 'bg-[#fef3c7] border-[#f59e0b] text-[#92400e]'
            }`}
          >
            <Database size={22} />
          </div>
          <div>
            <div
              className={`text-[16px] font-bold tracking-tight ${
                isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
              }`}
            >
              One-Time PII Migration Tool (Admin Only)
            </div>
            <div
              className={`text-[15px] mt-0.5 leading-snug ${
                isDark ? 'text-[#cbd5e1]' : 'text-[#475569]'
              }`}
            >
              Move personal data from public phones to phonePrivate with full backups. Nothing is deleted.
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 px-4 py-2 rounded-xl text-[15px] font-bold border ${
            isDark
              ? 'bg-[#0f766e] border-[#0f766e] text-[#ffffff]'
              : 'bg-[#0f766e] border-[#0f766e] text-[#ffffff]'
          }`}
        >
          {expanded ? 'Hide' : 'Open'}
        </span>
      </button>

      {expanded && (
        <div
          className={`px-6 sm:px-8 pb-8 pt-6 border-t space-y-6 ${
            isDark ? 'border-[#334155]' : 'border-[#cbd5e1]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p
              className={`text-[15px] leading-relaxed ${
                isDark ? 'text-[#e2e8f0]' : 'text-[#334155]'
              }`}
            >
              Run <strong className={isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'}>Step 1</strong> first (backs up original docs to{' '}
              <code
                className={`px-1.5 py-0.5 rounded font-mono text-[15px] ${
                  isDark ? 'bg-[#0f172a] text-[#5eead4]' : 'bg-[#f1f5f9] text-[#0f766e]'
                }`}
              >
                phones_legacy_backup
              </code>{' '}
              &amp;{' '}
              <code
                className={`px-1.5 py-0.5 rounded font-mono text-[15px] ${
                  isDark ? 'bg-[#0f172a] text-[#5eead4]' : 'bg-[#f1f5f9] text-[#0f766e]'
                }`}
              >
                recoveries_legacy_backup
              </code>{' '}
              and copies private fields to{' '}
              <code
                className={`px-1.5 py-0.5 rounded font-mono text-[15px] ${
                  isDark ? 'bg-[#0f172a] text-[#5eead4]' : 'bg-[#f1f5f9] text-[#0f766e]'
                }`}
              >
                phonePrivate
              </code>
              ). Only after verifying counts, run{' '}
              <strong className={isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'}>Step 2</strong> to remove personal fields from public docs.
            </p>
            <button
              type="button"
              onClick={scanStats}
              disabled={scanning || !!runningStep}
              className={`shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-[15px] font-bold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                isDark
                  ? 'bg-[#334155] border-[#475569] text-[#f8fafc] hover:bg-[#475569]'
                  : 'bg-[#f1f5f9] border-[#94a3b8] text-[#0f172a] hover:bg-[#e2e8f0]'
              }`}
            >
              <RefreshCw size={16} className={scanning ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
              <StatMini label="Total phones" value={stats.totalPhones} isDark={isDark} />
              <StatMini label="Phones w/ PII" value={stats.phonesWithPii} warn={stats.phonesWithPii > 0} isDark={isDark} />
              <StatMini label="phones_legacy_backup" value={stats.backupPhones} isDark={isDark} />
              <StatMini label="phonePrivate" value={stats.privatePhones} isDark={isDark} />
              <StatMini
                label="Recoveries w/ name"
                value={stats.recoveriesWithOwnerName}
                warn={stats.recoveriesWithOwnerName > 0}
                isDark={isDark}
              />
              <StatMini label="recoveries backup" value={stats.backupRecoveries} isDark={isDark} />
            </div>
          )}

          <div className="flex flex-col md:flex-row gap-4">
            <button
              type="button"
              onClick={runStep1BackupAndCopy}
              disabled={!!runningStep}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#0f766e] hover:bg-[#115e59] text-[#ffffff] font-bold text-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-[#475569] disabled:text-[#e2e8f0]"
            >
              {runningStep === 'backup' ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
              Step 1: Backup &amp; Copy to Private
            </button>

            <div
              className={`flex-1 flex flex-col gap-4 p-5 rounded-2xl border ${
                isDark
                  ? 'bg-[#2a1517] border-[#b91c1c]'
                  : 'bg-[#fef2f2] border-[#fca5a5]'
              }`}
            >
              <label
                className={`flex items-start gap-3 text-[15px] leading-snug cursor-pointer ${
                  isDark ? 'text-[#f8fafc]' : 'text-[#0f172a]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={confirmStrip}
                  onChange={(e) => setConfirmStrip(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#dc2626] shrink-0"
                />
                <span>
                  I verified Step 1 backups and want to strip personal fields from public{' '}
                  <code className="font-mono font-semibold">phones</code> and{' '}
                  <code className="font-mono font-semibold">recoveries</code> (backups stay saved).
                </span>
              </label>
              <button
                type="button"
                onClick={runStep2StripPublicPii}
                disabled={!confirmStrip || !!runningStep}
                className={`flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-[15px] transition-colors ${
                  !confirmStrip || !!runningStep
                    ? isDark
                      ? 'bg-[#334155] border border-[#475569] text-[#cbd5e1] cursor-not-allowed'
                      : 'bg-[#e2e8f0] border border-[#94a3b8] text-[#334155] cursor-not-allowed'
                    : 'bg-[#dc2626] hover:bg-[#b91c1c] text-[#ffffff] cursor-pointer'
                }`}
              >
                {runningStep === 'strip' ? <Loader2 size={18} className="animate-spin" /> : <ShieldAlert size={18} />}
                Step 2: Strip PII from Public Docs
              </button>
            </div>
          </div>

          {log.length > 0 && (
            <div
              className={`border rounded-2xl p-4 font-mono text-[15px] space-y-1.5 max-h-48 overflow-y-auto ${
                isDark
                  ? 'bg-[#0f172a] border-[#334155] text-[#e2e8f0]'
                  : 'bg-[#f8fafc] border-[#cbd5e1] text-[#0f172a]'
              }`}
            >
              {log.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const StatMini: React.FC<{ label: string; value: number; warn?: boolean; isDark: boolean }> = ({
  label,
  value,
  warn,
  isDark,
}) => (
  <div
    className={`p-3.5 rounded-2xl border ${
      warn
        ? isDark
          ? 'border-[#d97706] bg-[#271f14]'
          : 'border-[#f59e0b] bg-[#fef3c7]'
        : isDark
          ? 'border-[#334155] bg-[#0f172a]'
          : 'border-[#cbd5e1] bg-[#f8fafc]'
    }`}
  >
    <div
      className={`text-2xl font-extrabold tabular-nums ${
        warn
          ? isDark
            ? 'text-[#fcd34d]'
            : 'text-[#92400e]'
          : isDark
            ? 'text-[#f8fafc]'
            : 'text-[#0f172a]'
      }`}
    >
      {value}
    </div>
    <div
      className={`text-[15px] font-semibold mt-1 leading-tight break-words ${
        warn
          ? isDark
            ? 'text-[#fde68a]'
            : 'text-[#78350f]'
          : isDark
            ? 'text-[#cbd5e1]'
            : 'text-[#475569]'
      }`}
    >
      {label}
    </div>
  </div>
);

export default MigrationPanel;
