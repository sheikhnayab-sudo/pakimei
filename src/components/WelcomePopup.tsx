import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const STORAGE_KEY = 'pakimei_welcome_seen';
const EXCLUDED_PATHS = ['/privacy', '/terms', '/contact', '/admin'];

const isExcludedPath = (pathname: string): boolean => {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  return EXCLUDED_PATHS.some(
    (excluded) => normalized === excluded || normalized.startsWith(`${excluded}/`)
  );
};

const hasSeenWelcome = (): boolean => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const markWelcomeSeen = (): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors (private mode / blocked storage)
  }
};

const WelcomePopup: React.FC = () => {
  const location = useLocation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return hasSeenWelcome();
  });

  const isOpen = !dismissed && !isExcludedPath(location.pathname);

  const handleClose = () => {
    markWelcomeSeen();
    setDismissed(true);
  };

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        markWelcomeSeen();
        setDismissed(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-popup-title"
          dir="rtl"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className={`absolute inset-0 backdrop-blur-sm ${
              isDark ? 'bg-black/75' : 'bg-slate-900/55'
            }`}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 18 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className={`font-urdu relative z-10 flex w-full max-w-2xl max-h-[90dvh] flex-col overflow-hidden rounded-3xl border shadow-2xl ${
              isDark
                ? 'border-white/15 bg-[#141236] text-slate-100'
                : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            {/* Header */}
            <div
              className={`flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-7 sm:py-5 ${
                isDark ? 'border-white/10' : 'border-slate-200'
              }`}
            >
              <h2
                id="welcome-popup-title"
                className={`text-2xl sm:text-3xl font-bold leading-[2.2] ${
                  isDark ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                <span dir="ltr">PakIMEI</span> میں خوش آمدید
              </h2>
              <button
                type="button"
                onClick={handleClose}
                aria-label="بند کریں"
                className={`mt-2 shrink-0 rounded-full border p-2 transition-colors ${
                  isDark
                    ? 'border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                    : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div
              className={`overflow-y-auto px-5 py-5 sm:px-7 sm:py-6 space-y-6 text-base sm:text-lg leading-[2.2] ${
                isDark ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              <section className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-bold leading-[2.2] text-pak-teal">
                  یہ ویب سائٹ کس کام کی ہے؟
                </h3>
                <p className="leading-[2.2]">
                  گم یا چوری شدہ موبائل کی رپورٹ درج کرنے اور پرانا فون خریدنے یا ریپیئر کرنے سے پہلے <span dir="ltr">IMEI</span> چیک کرنے کے لیے۔
                </p>
              </section>

              <section
                className={`space-y-2 border-t pt-5 ${
                  isDark ? 'border-white/10' : 'border-slate-200/80'
                }`}
              >
                <h3 className="text-xl sm:text-2xl font-bold leading-[2.2] text-pak-teal">
                  اکاؤنٹ بنا کر آپ کیا کر سکتے ہیں؟
                </h3>
                <ul className="space-y-2 leading-[2.2]">
                  <li>• اپنے گم یا چوری شدہ فون کی رپورٹ درج کریں</li>
                  <li>• فون مل جائے تو اسے <span dir="ltr">Recovered</span> مارک کریں</li>
                  <li>• رپورٹ شدہ فون دکان پر آئے تو ایڈمن کو اطلاع دیں</li>
                </ul>
              </section>

              <section
                className={`space-y-2 border-t pt-5 ${
                  isDark ? 'border-white/10' : 'border-slate-200/80'
                }`}
              >
                <h3 className="text-xl sm:text-2xl font-bold leading-[2.2] text-pak-red">
                  رپورٹ شدہ فون ملے تو کیا کریں؟
                </h3>
                <ul className="space-y-2 leading-[2.2]">
                  <li>• فون ان لاک یا فروخت نہ کریں</li>
                  <li>• لانے والے سے جھگڑا نہ کریں</li>
                  <li>• پولیس <span dir="ltr">15</span> یا <span dir="ltr">CPLC</span> کو اطلاع دیں</li>
                  <li>• <bdi dir="ltr">&quot;Ye phone meri dukaan par hai&quot;</bdi> بٹن دبائیں</li>
                </ul>
              </section>

              <div
                className={`rounded-2xl border px-4 py-3 sm:px-5 sm:py-4 text-sm sm:text-base leading-[2.2] ${
                  isDark
                    ? 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                    : 'border-amber-400/50 bg-amber-50 text-amber-950'
                }`}
              >
                یہ ایک نجی اور مفت سروس ہے، سرکاری یا <span dir="ltr">CPLC</span> کی آفیشل ویب سائٹ نہیں۔
              </div>
            </div>

            {/* Footer */}
            <div
              className={`border-t px-5 py-4 sm:px-7 ${
                isDark
                  ? 'border-white/10 bg-black/25'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={handleClose}
                className="w-full rounded-2xl bg-pak-teal px-6 py-2.5 text-lg sm:text-xl font-bold leading-[2.2] text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.99]"
              >
                سمجھ گیا
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default WelcomePopup;
