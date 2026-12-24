import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Store,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  MessageCircle,
  Lock,
  AlertTriangle,
  Phone,
  MapPin,
  User,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { formatWhatsAppNumber } from '../constants';
import { sendShopAlertEmail } from '../services/emailService';

interface ShopAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportId: string;
  imei: string;
  onRequireLogin: () => void;
}

interface SubmittedSummary {
  shopName: string;
  contactPerson: string;
  phone: string;
  shopAddress: string;
  note: string;
  imei: string;
  reportId: string;
  emailSent: boolean;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_IMEI_REGEX = /^[0-9]{15}$/;

const ShopAlertModal: React.FC<ShopAlertModalProps> = ({
  isOpen,
  onClose,
  reportId,
  imei,
  onRequireLogin,
}) => {
  const { currentUser } = useAuth();
  const [shopName, setShopName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState<SubmittedSummary | null>(null);

  const cleanImei = String(imei || '').replace(/\D/g, '').slice(0, 15);
  const cleanReportId = String(reportId || '').trim();

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSubmitted(null);
      setShopName('');
      setContactPerson('');
      setPhone('');
      setShopAddress('');
      setNote('');
    }
  }, [isOpen, cleanReportId, cleanImei]);

  if (!isOpen) return null;

  const rawAdminWa = String(import.meta.env.VITE_ADMIN_WHATSAPP || '').trim();
  const formattedAdminWa = rawAdminWa ? formatWhatsAppNumber(rawAdminWa) : '';
  const hasAdminWhatsApp = /^\d{10,15}$/.test(formattedAdminWa);

  const buildAdminWhatsAppUrl = (summary: SubmittedSummary): string => {
    const lines = [
      '*SHOP ALERT — PAKIMEI*',
      'Ye phone meri dukaan par aaya hai.',
      '',
      `*IMEI:* ${summary.imei}`,
      `*Report ID:* ${summary.reportId}`,
      `*Shop:* ${summary.shopName}`,
      `*Contact Person:* ${summary.contactPerson}`,
      `*Phone:* ${summary.phone}`,
      `*Address:* ${summary.shopAddress}`,
    ];
    if (summary.note) {
      lines.push(`*Note:* ${summary.note}`);
    }
    return `https://wa.me/${formattedAdminWa}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!currentUser) {
      toast.error('Pehle Google se login karein.');
      onRequireLogin();
      return;
    }

    if (!currentUser.emailVerified || !currentUser.email || currentUser.email.length < 3) {
      setErrorMsg(
        'Verified Google email zaroori hai. A verified Google account email is required to send a shop alert.'
      );
      return;
    }

    if (!VALID_ID_REGEX.test(cleanReportId) || !VALID_IMEI_REGEX.test(cleanImei)) {
      setErrorMsg('Report ID ya IMEI durust nahi hai. Please search the IMEI again.');
      return;
    }

    const trimmedShopName = shopName.trim().slice(0, 120);
    const trimmedContact = contactPerson.trim().slice(0, 100);
    const trimmedPhone = phone.trim().slice(0, 25);
    const trimmedAddress = shopAddress.trim().slice(0, 300);
    const trimmedNote = note.trim().slice(0, 500);
    const reporterEmail = currentUser.email.trim().slice(0, 200);

    if (trimmedShopName.length < 2) {
      setErrorMsg('Dukaan ka naam kam az kam 2 haroof ka likhein (min 2 characters).');
      return;
    }
    if (trimmedContact.length < 2) {
      setErrorMsg('Rabta karne walay ka naam likhein (min 2 characters).');
      return;
    }
    if (trimmedPhone.length < 7) {
      setErrorMsg('Durust phone number likhein (7–25 characters).');
      return;
    }
    if (trimmedAddress.length < 5) {
      setErrorMsg('Dukaan ka mukammal pata likhein (min 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'shopAlerts'), {
        reportId: cleanReportId,
        imei: cleanImei,
        reporterUid: currentUser.uid,
        reporterEmail,
        shopName: trimmedShopName,
        contactPerson: trimmedContact,
        phone: trimmedPhone,
        shopAddress: trimmedAddress,
        note: trimmedNote,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      let emailSent = false;
      try {
        emailSent = await sendShopAlertEmail({
          reportId: cleanReportId,
          imei: cleanImei,
          shopName: trimmedShopName,
          contactPerson: trimmedContact,
          phone: trimmedPhone,
          shopAddress: trimmedAddress,
          note: trimmedNote,
          reporterEmail,
        });
      } catch (emailErr) {
        console.warn('Shop alert saved, email notification failed:', emailErr);
        emailSent = false;
      }

      setSubmitted({
        shopName: trimmedShopName,
        contactPerson: trimmedContact,
        phone: trimmedPhone,
        shopAddress: trimmedAddress,
        note: trimmedNote,
        imei: cleanImei,
        reportId: cleanReportId,
        emailSent,
      });
      toast.success('Shop alert mehfooz ho gaya hai. Admin ko ittila de di gayi hai.');
    } catch (err: any) {
      console.error('Shop alert submit error:', err);
      if (err?.code === 'permission-denied') {
        setErrorMsg(
          'Alert save nahi ho saka. Yaqeen karein ke aapka Google email verified hai aur report maujood hai.'
        );
      } else {
        setErrorMsg('Alert save nahi ho saka. Internet check karke dobara koshish karein.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={submitting ? undefined : onClose}
          className="absolute inset-0 bg-black/85 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 20 }}
          className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-amber-400/30 bg-slate-950/95 shadow-2xl"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-slate-950/95 px-6 py-5 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/15 p-2.5 text-amber-300">
                <Store size={22} />
              </div>
              <div>
                <h3 className="font-display text-lg font-black uppercase tracking-tight text-white">
                  Ye phone meri dukaan par hai
                </h3>
                <p className="text-[11px] font-bold uppercase tracking-widest text-white/45">
                  Shop Alert to PakIMEI Admin
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full p-2 text-white/50 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-6">
            {!currentUser ? (
              <div className="py-6 text-center space-y-5">
                <Lock className="mx-auto text-amber-300" size={44} />
                <div>
                  <h4 className="text-xl font-black text-white mb-2">
                    Google Login Zaroori Hai
                  </h4>
                  <p className="text-sm text-white/65 leading-relaxed">
                    Shop alert bhejne ke liye pehle apne verified Google account se login karein. Owner ki zati maloomat aapko nahi dikhayi jayegi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="w-full rounded-2xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black transition-transform hover:scale-[1.02] active:scale-95"
                >
                  Log in with Google
                </button>
              </div>
            ) : submitted ? (
              <div className="space-y-6">
                <div className="rounded-2xl border border-pak-teal/30 bg-pak-teal/10 p-5 text-center">
                  <CheckCircle2 className="mx-auto mb-3 text-pak-teal" size={44} />
                  <h4 className="text-xl font-black text-white">
                    Alert Save Ho Gaya Hai
                  </h4>
                  <p className="mt-1.5 text-sm text-white/75">
                    Shukriya! PakIMEI admin ko aapki dukaan ki maloomat mil gayi hain. Owner se admin khud rabta karega.
                  </p>
                  <p className="mt-2 font-mono text-xs text-pak-teal">
                    IMEI: {submitted.imei} &bull; Ref: {submitted.reportId.slice(0, 8).toUpperCase()}
                  </p>
                </div>

                {/* Mandatory safety instructions */}
                <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-red-300 font-black uppercase tracking-wider text-xs">
                    <ShieldAlert size={18} />
                    Zaroori Hifazati Hidayat / Important Safety Notice
                  </div>
                  <ul className="space-y-2.5 text-sm text-white/90 leading-relaxed list-disc pl-5">
                    <li>
                      <strong className="text-white">Do not unlock the phone.</strong> Phone ko unlock, reset, ya software na karein.
                    </li>
                    <li>
                      <strong className="text-white">Do not confront anyone.</strong> Kisi se behas, jhagra, ya zabardasti na karein.
                    </li>
                    <li>
                      <strong className="text-white">Inform Police 15 or CPLC.</strong> Foran qareebi police station, 15, ya CPLC ko ittila dein.
                    </li>
                  </ul>
                </div>

                {!submitted.emailSent && (
                  <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-400/20 rounded-xl p-3">
                    Alert database mein save ho chuka hai. Email notification send nahi ho saki, is liye neeche WhatsApp button se admin ko ittila de dein.
                  </p>
                )}

                <div className="flex flex-col gap-3">
                  {hasAdminWhatsApp ? (
                    <a
                      href={buildAdminWhatsAppUrl(submitted)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-4 text-sm font-black uppercase tracking-widest text-white shadow-lg shadow-[#25D366]/20 transition-all hover:brightness-105"
                    >
                      <MessageCircle size={18} /> Admin ko WhatsApp karein
                    </a>
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs text-white/65">
                      Admin WhatsApp number abhi set nahi hai. Zaroori ittila ke liye{' '}
                      <a
                        href="mailto:sheikhnayab@gmail.com"
                        className="font-bold text-pak-teal hover:underline"
                      >
                        sheikhnayab@gmail.com
                      </a>{' '}
                      par email karein.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full rounded-2xl border border-white/15 bg-white/5 py-3.5 text-xs font-black uppercase tracking-widest text-white/80 hover:bg-white/10 transition-colors"
                  >
                    Band Karein / Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-white/70 leading-relaxed flex items-start gap-2.5">
                  <Lock size={16} className="text-pak-teal shrink-0 mt-0.5" />
                  <span>
                    Aapki maloomat sirf verified PakIMEI admin ko nazar ayegi. Privacy ke tehat owner ki zati maloomat aapko nahi dikhayi jayegi.
                  </span>
                </div>

                {/* Read-only auto-filled fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[10px] font-black uppercase tracking-widest text-white/40">
                      IMEI (Auto-filled)
                    </label>
                    <input
                      type="text"
                      value={cleanImei}
                      readOnly
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 font-mono text-xs font-bold text-pak-teal outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-black uppercase tracking-widest text-white/40">
                      Report ID (Auto-filled)
                    </label>
                    <input
                      type="text"
                      value={cleanReportId}
                      readOnly
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 font-mono text-xs font-bold text-white/70 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white/55">
                    <Store size={12} className="text-amber-300" /> Shop Name / Dukaan ka Naam *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Bilal Mobile Repairing"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-amber-400 outline-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white/55">
                      <User size={12} className="text-amber-300" /> Contact Person *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Aapka naam"
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-amber-400 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white/55">
                      <Phone size={12} className="text-amber-300" /> Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      minLength={7}
                      maxLength={25}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03XX-XXXXXXX"
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-amber-400 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white/55">
                    <MapPin size={12} className="text-amber-300" /> Shop Address / Dukaan ka Pata *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={300}
                    value={shopAddress}
                    onChange={(e) => setShopAddress(e.target.value)}
                    placeholder="Market, shop number, area, shehar"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-amber-400 outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white/55">
                    <FileText size={12} className="text-amber-300" /> Short Note / Mukhtasir Note (Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Phone kis halat mein hai ya kya kaam karwane aaya tha (max 500 chars)"
                    className="w-full resize-none rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-amber-400 outline-none transition-colors"
                  />
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-300">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className="rounded-2xl border border-white/15 px-6 py-3.5 text-xs font-black uppercase tracking-widest text-white/70 hover:bg-white/10 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3.5 text-xs font-black uppercase tracking-widest text-slate-950 transition-all hover:bg-amber-300 disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="animate-spin" size={16} /> Saving Alert...
                      </>
                    ) : (
                      <>
                        <Store size={16} /> Alert Admin Ko Bhejein
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ShopAlertModal;
