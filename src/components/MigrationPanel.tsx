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
    <div className="glass rounded-[2rem] border border-pak-orange/30 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-8 py-5 flex items-center justify-between text-left hover:bg-white/5 transition-all"
      >
        <div className="flex items-center gap-3">
          <Database className="text-pak-orange" size={20} />
          <div>
            <div className="text-sm font-black uppercase tracking-widest text-white">
              One-Time PII Migration Tool (Admin Only)
            </div>
            <div className="text-xs text-white/50 mt-0.5">
              Move personal data from public phones to phonePrivate with full backups. Nothing is deleted.
            </div>
          </div>
        </div>
        <span className="text-xs font-black uppercase tracking-widest text-pak-orange">
          {expanded ? 'Hide' : 'Open'}
        </span>
      </button>

      {expanded && (
        <div className="px-8 pb-8 pt-2 border-t border-white/10 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-white/60 leading-relaxed">
              Run <strong>Step 1</strong> first (backs up original docs to{' '}
              <code>phones_legacy_backup</code> &amp; <code>recoveries_legacy_backup</code> and copies
              private fields to <code>phonePrivate</code>). Only after verifying counts, run{' '}
              <strong>Step 2</strong> to remove personal fields from public docs.
            </p>
            <button
              type="button"
              onClick={scanStats}
              disabled={scanning || !!runningStep}
              className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-bold hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw size={14} className={scanning ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
              <StatMini label="Total phones" value={stats.totalPhones} />
              <StatMini label="Phones w/ PII" value={stats.phonesWithPii} warn={stats.phonesWithPii > 0} />
              <StatMini label="phones_legacy_backup" value={stats.backupPhones} />
              <StatMini label="phonePrivate" value={stats.privatePhones} />
              <StatMini
                label="Recoveries w/ name"
                value={stats.recoveriesWithOwnerName}
                warn={stats.recoveriesWithOwnerName > 0}
              />
              <StatMini label="recoveries backup" value={stats.backupRecoveries} />
            </div>
          )}

          <div className="flex flex-col md:flex-row gap-4">
            <button
              type="button"
              onClick={runStep1BackupAndCopy}
              disabled={!!runningStep}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-pak-teal text-navy-900 font-black uppercase tracking-widest text-xs disabled:opacity-50"
            >
              {runningStep === 'backup' ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              Step 1: Backup &amp; Copy to Private
            </button>

            <div className="flex-1 flex flex-col gap-3 p-4 rounded-2xl bg-pak-red/5 border border-pak-red/20">
              <label className="flex items-start gap-2.5 text-xs text-white/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmStrip}
                  onChange={(e) => setConfirmStrip(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I verified Step 1 backups and want to strip personal fields from public{' '}
                  <code>phones</code> and <code>recoveries</code> (backups stay saved).
                </span>
              </label>
              <button
                type="button"
                onClick={runStep2StripPublicPii}
                disabled={!confirmStrip || !!runningStep}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-pak-red text-white font-black uppercase tracking-widest text-xs disabled:opacity-40"
              >
                {runningStep === 'strip' ? <Loader2 size={16} className="animate-spin" /> : <ShieldAlert size={16} />}
                Step 2: Strip PII from Public Docs
              </button>
            </div>
          </div>

          {log.length > 0 && (
            <div className="bg-black/40 border border-white/10 rounded-xl p-4 font-mono text-[11px] text-white/70 space-y-1 max-h-40 overflow-y-auto">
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

const StatMini = ({ label, value, warn }: { label: string; value: number; warn?: boolean }) => (
  <div className={`p-3 rounded-xl border ${warn ? 'border-pak-orange/40 bg-pak-orange/10' : 'border-white/10 bg-white/5'}`}>
    <div className={`text-2xl font-black ${warn ? 'text-pak-orange' : 'text-white'}`}>{value}</div>
    <div className="text-[10px] font-bold uppercase tracking-wider text-white/50 mt-1">{label}</div>
  </div>
);

export default MigrationPanel;
