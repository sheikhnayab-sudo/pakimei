import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { APK_DOWNLOAD_URL, shouldShowApkDownload } from '../lib/apkDownload';

const Footer: React.FC = () => {
  const { t } = useLanguage();
  const [showApkDownload, setShowApkDownload] = useState<boolean>(() => shouldShowApkDownload());

  useEffect(() => {
    setShowApkDownload(shouldShowApkDownload());
  }, []);
  
  return (
    <footer className="border-t border-white/10 py-16 px-4 text-center glass rounded-t-3xl border-b-0 border-x-0 mt-20">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 mb-8 text-sm font-bold uppercase tracking-widest text-white/40">
          <Link to="/privacy" className="hover:text-pak-teal transition-all">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-pak-teal transition-all">Terms of Service</Link>
          <Link to="/about" className="hover:text-pak-teal transition-all">About Us</Link>
          <Link to="/contact" className="hover:text-pak-teal transition-all">Contact Us</Link>
        </div>

        {showApkDownload && (
          <div className="mb-8 flex justify-center">
            <a
              href={APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-pak-teal px-6 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-pak-teal/20 transition-all hover:brightness-110 active:scale-95"
            >
              <Download size={16} />
              Android App Download Karein
            </a>
          </div>
        )}

        <div className="mx-auto mb-8 max-w-3xl rounded-2xl border border-amber-400/25 bg-amber-500/10 px-5 py-4 text-center text-xs leading-relaxed text-amber-100/90 sm:text-sm">
          <p className="font-bold text-amber-300">
            Disclaimer: PakIMEI is a private, free service — not a government, police, PTA, or official CPLC website.
            It does not track phones. You must still report theft to your nearest police station or CPLC.
          </p>
          <p className="mt-1.5 font-medium text-white/75">
            Wazaahat: PakIMEI aik private aur free service hai — yeh sarkari, police, PTA ya official CPLC website nahi hai.
            Yeh phone track nahi karta. Chori ki report apne qareebi police station ya CPLC mein zaroor darj karwayein.
          </p>
        </div>
        
        <p className="text-base font-bold text-white/50 tracking-wide">
          {t('footer_copy', { year: new Date().getFullYear() })}
        </p>
        <p className="mt-3 text-xs font-black uppercase tracking-[0.2em] text-white/25">
          {t('footer_sub')}
        </p>
      </div>
    </footer>
  );
};

export default Footer;
