import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Search, ShieldCheck, AlertCircle, Phone, Smartphone, History, ChevronRight, CheckCircle2, ListFilter, Download } from 'lucide-react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { APK_DOWNLOAD_URL, shouldShowApkDownload } from '../lib/apkDownload';

const Home: React.FC = () => {
  const { t } = useLanguage();
  const [imei, setImei] = useState('');
  const navigate = useNavigate();
  const [recoveryCount, setRecoveryCount] = useState(0);
  const [totalRegistered, setTotalRegistered] = useState(0);
  const [showApkDownload, setShowApkDownload] = useState<boolean>(() => shouldShowApkDownload());

  useEffect(() => {
    setShowApkDownload(shouldShowApkDownload());
  }, []);

  useEffect(() => {
    let active = true;

    const loadCounts = async () => {
      try {
        const [recoveriesCountSnap, phonesCountSnap] = await Promise.all([
          getCountFromServer(query(collection(db, 'phones'), where('status', '==', 'recovered'))),
          getCountFromServer(collection(db, 'phones')),
        ]);
        if (!active) return;
        setRecoveryCount(recoveriesCountSnap.data().count);
        setTotalRegistered(phonesCountSnap.data().count);
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.LIST, 'phones');
        } catch {
          // Keep UI resilient if offline
        }
      }
    };

    loadCounts();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (imei.length >= 14) {
      navigate(`/search?q=${imei}`);
    }
  };

  const features = [
    {
      icon: <ShieldCheck className="text-pak-teal" size={32} />,
      title: t('feat_database_title'),
      desc: t('feat_database_desc')
    },
    {
      icon: <Smartphone className="text-pak-red" size={32} />,
      title: t('feat_search_title'),
      desc: t('feat_search_desc')
    },
    {
      icon: <History className="text-pak-teal" size={32} />,
      title: t('feat_logs_title'),
      desc: t('feat_logs_desc')
    }
  ];

  return (
    <div className="flex flex-col gap-16 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 pt-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
                <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
                  <span className="block text-pak-red drop-shadow-lg">{t('hero_tagline')}</span>
                  <span className="block drop-shadow-xl">{t('hero_title')}</span>
                </h1>
                <p className="mx-auto mt-6 max-w-2xl text-lg text-white/80 sm:text-xl font-medium leading-relaxed">
                  {t('hero_desc')}
                </p>
            </motion.div>

            {/* Search Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mx-auto mt-10 max-w-xl"
            >
                <form onSubmit={handleSearch} className="relative group">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-5 pointer-events-none text-white/40 group-focus-within:text-pak-teal">
                    <Search size={22} />
                  </div>
                  <input
                    type="text"
                    maxLength={15}
                    value={imei}
                    onChange={(e) => setImei(e.target.value.replace(/\D/g, ''))}
                    placeholder={t('search_placeholder')}
                    className="glass-input block w-full rounded-2xl py-6 pl-14 pr-36 text-xl text-white shadow-2xl placeholder:text-white/30"
                  />
                  <button
                    type="submit"
                    className="btn-glass-primary absolute right-3 top-3 bottom-3 rounded-xl px-8 font-black text-white text-xs uppercase tracking-widest"
                  >
                    {t('search_btn')}
                  </button>
                </form>
              <div className="mt-4 flex justify-center gap-4 text-xs font-semibold uppercase tracking-widest text-pak-muted">
                <span>15-Digit IMEI</span>
                <span className="opacity-20">|</span>
                <span>Instant Result</span>
                <span className="opacity-20">|</span>
                <span>Community Reported</span>
              </div>

              {showApkDownload && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <a
                    href={APK_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-pak-teal px-7 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-lg shadow-pak-teal/20 transition-all hover:brightness-110 active:scale-95"
                  >
                    <Download size={18} />
                    Android App Download Karein
                  </a>
                  <p className="text-xs font-medium text-pak-muted">
                    install karte waqt &quot;Unknown apps&quot; ki ijazat deni hogi.
                  </p>
                </div>
              )}

              {/* LIVE STATS */}
              <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 }}
                  className="flex items-center gap-6 glass p-8 rounded-3xl border border-pak-teal/30 hover:bg-pak-teal/5 transition-all text-left group"
                >
                  <div className="p-5 rounded-2xl bg-pak-teal/10 text-pak-teal border border-pak-teal/20 group-hover:scale-110 transition-all">
                    <CheckCircle2 size={40} />
                  </div>
                  <div>
                    <div className="font-display text-5xl font-black text-pak-teal tracking-tighter leading-none mb-1">
                      {recoveryCount}
                    </div>
                    <div className="text-white/60 text-sm font-bold uppercase tracking-widest leading-tight">
                      Phones Owners Ko<br/>Wapas Mile
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 }}
                  className="flex items-center gap-6 glass p-8 rounded-3xl border border-white/10 hover:bg-white/5 transition-all text-left group"
                >
                  <div className="p-5 rounded-2xl bg-white/5 text-white/40 border border-white/10 group-hover:scale-110 transition-all">
                    <ListFilter size={40} />
                  </div>
                  <div>
                    <div className="font-display text-5xl font-black text-white tracking-tighter leading-none mb-1">
                      {totalRegistered}
                    </div>
                    <div className="text-white/40 text-sm font-bold uppercase tracking-widest leading-tight">
                      Total Devices<br/>Registered
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats/Quick Actions */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 md:grid-cols-2">
          <Link
            to="/register"
            className="glass group flex flex-col items-start gap-4 rounded-3xl p-10 transition-all hover:scale-[1.02] active:scale-95"
          >
            <div className="rounded-2xl bg-pak-red/20 p-5 text-pak-red border border-pak-red/30 group-hover:bg-pak-red/30 shadow-lg shadow-pak-red/10">
              <AlertCircle size={36} />
            </div>
            <div>
              <h3 className="font-display text-3xl font-bold text-white">{t('action_register_title')}</h3>
              <p className="mt-3 text-white/70 text-base leading-relaxed">{t('action_register_desc')}</p>
            </div>
            <div className="mt-auto flex items-center gap-2 text-sm font-black text-pak-red uppercase tracking-widest group-hover:gap-4 transition-all">
              {t('action_register_btn')} <ChevronRight size={20} />
            </div>
          </Link>

          <Link
            to="/how-it-works"
            className="glass group flex flex-col items-start gap-4 rounded-3xl p-10 transition-all hover:scale-[1.02] active:scale-95"
          >
            <div className="rounded-2xl bg-pak-teal/20 p-5 text-pak-teal border border-pak-teal/30 group-hover:bg-pak-teal/30 shadow-lg shadow-pak-teal/10">
              <Phone size={36} />
            </div>
            <div>
              <h3 className="font-display text-3xl font-bold text-white">{t('action_guide_title')}</h3>
              <p className="mt-3 text-white/70 text-base leading-relaxed">{t('action_guide_desc')}</p>
            </div>
            <div className="mt-auto flex items-center gap-2 text-sm font-black text-pak-teal uppercase tracking-widest group-hover:gap-4 transition-all">
              {t('action_guide_btn')} <ChevronRight size={20} />
            </div>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex flex-col items-center text-center"
              >
                <div className="mb-6">{f.icon}</div>
                <h4 className="font-display text-xl font-bold text-white">{f.title}</h4>
                <p className="mt-2 text-sm text-pak-muted leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
