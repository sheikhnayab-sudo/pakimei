import React from 'react';
import { motion } from 'motion/react';
import { Users, Target, Rocket, Heart, Globe, Languages, ShieldCheck } from 'lucide-react';

const AboutUs: React.FC = () => {
  return (
    <div className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="font-display text-5xl md:text-6xl font-black text-white mb-6 tracking-tighter outline-glow">
            About <span className="text-pak-teal">Us</span>
          </h1>
          <p className="text-xl text-white/60 max-w-2xl mx-auto font-medium">
            The story behind a private, free community-driven IMEI registry.
          </p>
        </motion.div>

        <div className="space-y-12">
          {/* Founder Section */}
          <section className="glass rounded-3xl p-8 border border-white/10 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-5 -rotate-12">
              <Users size={200} />
            </div>
            
            <div className="relative z-10">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-6 flex items-center gap-3">
                <Heart className="text-pak-red" size={24} />
                Our Origin Story
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-white/70">
                <div className="space-y-4">
                  <h3 className="text-white font-bold text-lg border-b border-pak-teal/20 pb-2">English</h3>
                  <p>PakIMEI was created by <span className="text-pak-teal font-bold">Sheikh Nayab</span> from Karachi. As a mobile software professional, Sheikh witnessed many people losing their phones with no simple way for independent workshops to check whether a device had been reported lost or stolen.</p>
                  <p>In 2025, this private, free platform was launched to let people submit and search lost or stolen IMEI reports. PakIMEI is not a government, police, PTA, or CPLC service and does not track phones.</p>
                </div>
                <div className="space-y-4">
                  <h3 className="text-white font-bold text-lg border-b border-pak-teal/20 pb-2">Roman Urdu</h3>
                  <p>PakIMEI Karachi ke rehne walay <span className="text-pak-teal font-bold">Sheikh Nayab</span> ne banayi hai. Unhon ne dekha ke log apne phones kho dete hain lekin local workshops ke paas aasan tariqa nahi hota ke check kar sakein phone chori ya gumshuda report hua hai ya nahi.</p>
                  <p>2025 mein yeh private aur free platform shuru kiya gaya takay log reports darj aur check kar sakein. Yeh sarkari, police, PTA ya CPLC website nahi hai aur phone track nahi karta.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Mission & Vision */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="glass rounded-3xl p-8 border border-white/10 shadow-xl">
              <div className="flex items-center gap-3 mb-4 text-pak-teal">
                <Target size={24} />
                <h3 className="text-xl font-black uppercase tracking-tight">Our Mission</h3>
              </div>
              <div className="space-y-4 text-sm text-white/70">
                <p><span className="text-white font-bold">EN:</span> To offer a private, free community registry where users can report and check lost or stolen IMEIs alongside official police or CPLC reporting.</p>
                <p><span className="text-white font-bold">UR:</span> Aik private aur free community registry faraham karna jahan log police ya CPLC report ke saath gumshuda ya chori shuda IMEI darj aur check kar sakein.</p>
              </div>
            </section>

            <section className="glass rounded-3xl p-8 border border-white/10 shadow-xl">
              <div className="flex items-center gap-3 mb-4 text-pak-orange">
                <Rocket size={24} />
                <h3 className="text-xl font-black uppercase tracking-tight">Our Vision</h3>
              </div>
              <div className="space-y-4 text-sm text-white/70">
                <p><span className="text-white font-bold">EN:</span> Encouraging technicians and buyers to check IMEI reports before unlocking or purchasing, helping discourage resale of reported devices. Recovery is not guaranteed.</p>
                <p><span className="text-white font-bold">UR:</span> Technicians aur khareedaron ko hosla dena ke unlock ya khareedne se pehle IMEI check karein, takay reported phones ki khareed-o-farokht mushkil ho sake. Recovery ki guarantee nahi hai.</p>
              </div>
            </section>
          </div>

          {/* Key Value */}
          <section className="glass rounded-3xl p-8 border border-white/10 shadow-2xl bg-white/5">
            <div className="flex items-center gap-3 mb-6">
              <ShieldCheck className="text-pak-teal" size={24} />
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">Community Power</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-white/70">
              <p><span className="text-white font-bold">EN:</span> This platform is built for the community. By adding a report here, it becomes searchable for shopkeepers, technicians, and buyers who use this website.</p>
              <p><span className="text-white font-bold">UR:</span> Yeh platform community ke liye bana hai. Jab aap apni report yahan darj karte hain, toh is website par search karne walay dukan-dar, technicians aur khareedar usay dekh sakte hain.</p>
            </div>
          </section>
        </div>

        <div className="mt-12 text-center text-white/40 text-sm">
          Proudly serving Pakistan since 2025 | Developed by Sheikh Nayab
        </div>
      </div>
    </div>
  );
};

export default AboutUs;
