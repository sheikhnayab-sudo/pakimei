import React from 'react';
import { motion } from 'motion/react';
import {
  Globe,
  Languages,
  Database,
  Eye,
  Lock,
  Share2,
  Link2,
  HardDrive,
  Trash2,
  AlertTriangle,
} from 'lucide-react';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h1 className="font-display text-5xl md:text-6xl font-black text-white mb-6 tracking-tighter outline-glow">
            Privacy <span className="text-pak-teal">Policy</span>
          </h1>
          <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto font-medium">
            Accurate details on what PakIMEI collects, who can see it, which services receive it, and how to delete your data.
          </p>
        </motion.div>

        {/* Disclaimer Banner */}
        <div className="mb-10 rounded-3xl border border-amber-400/30 bg-amber-500/10 p-6 text-sm leading-relaxed text-white/85">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-amber-300 shrink-0 mt-0.5" size={22} />
            <div className="space-y-1.5">
              <p className="font-bold text-amber-300">
                Disclaimer: PakIMEI is a private, free community service — not a government, police, PTA, or official CPLC website. It does not track phones or guarantee recovery. Always report theft to your nearest police station or CPLC.
              </p>
              <p className="text-white/75">
                Wazaahat: PakIMEI aik private aur free service hai — yeh sarkari, police, PTA ya official CPLC website nahi hai. Yeh phone track nahi karta aur na hi phone wapas milne ki guarantee deta hai. Chori ki report apne qareebi police station ya CPLC mein zaroor darj karwayein.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-12">
          {/* English Version */}
          <section className="glass rounded-3xl p-8 border border-white/10 shadow-2xl">
            <div className="flex items-center gap-3 mb-8">
              <Globe className="text-pak-teal" size={24} />
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">English Version</h2>
            </div>

            <div className="space-y-8 text-white/75 leading-relaxed">
              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Database className="text-pak-teal" size={18} /> 1. Data We Collect
                </h3>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Registration details:</strong> Full name, CNIC number, contact number, WhatsApp number, current address (street, town, city), incident date/time, loss location, report type (stolen or lost), IMEI 1 (and optional IMEI 2), phone brand, model, color, and extra description.
                  </li>
                  <li>
                    <strong className="text-white">Proof & Live Selfie:</strong> Whether you filed a police report (yes/no), proof type (police FIR copy, mobile box photo, or purchase slip), the uploaded proof file, and a live selfie captured via the front camera.
                  </li>
                  <li>
                    <strong className="text-white">Google Sign-In details:</strong> Google account UID, email address, display name, profile photo URL, and email verification status (via Firebase Authentication).
                  </li>
                  <li>
                    <strong className="text-white">Fake-entry &amp; recovery reports:</strong> If a logged-in user flags an entry, we store the entry ID, reporter UID, reporter email, reason, and timestamp. If an owner marks a phone recovered, we store the device brand, model, city, how it was found, finder city, optional note, and timestamp.
                  </li>
                  <li>
                    <strong className="text-white">Shop alerts (<code>shopAlerts</code>):</strong> If a verified signed-in user submits &ldquo;Ye phone meri dukaan par hai&rdquo;, we store the report ID, IMEI, reporter UID and email, shop name, contact person, shop phone number, shop address, optional note, status (pending/handled), and timestamps.
                  </li>
                  <li>
                    <strong className="text-white">Browser storage:</strong> We save your language choice (<code>pakimei_lang</code>), theme (<code>theme</code>), last feed visit time, and local submission timestamps (for basic daily rate limiting) in your browser&apos;s localStorage. One-time reload and error-alert guards are stored in sessionStorage.
                  </li>
                  <li>
                    <strong className="text-white">Technical error alerts (only if an error occurs and configured):</strong> Error type, message, stack trace, page URL, browser user agent, and (when relevant to a failed upload or submission) related account/form context.
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Eye className="text-pak-teal" size={18} /> 2. What Is Public
                </h3>
                <p className="mb-2">
                  The following fields are stored in public Firestore collections (<code className="text-pak-teal">phones</code> and <code className="text-pak-teal">recoveries</code>) and can be queried without login:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Public phone reports (<code>phones</code>):</strong> Phone brand, model, color, city, IMEI 1 &amp; IMEI 2 (searchable by IMEI; visually masked on screen when logged out), report type, loss date/time, loss location, description, police report status (yes/no), proof type, status, verification flag, creator UID, and timestamps. If marked recovered: recovery date, how it was found, finder city, and recovery note.
                  </li>
                  <li>
                    <strong className="text-white">Public recovery records (<code>recoveries</code>):</strong> Phone ID, owner UID, brand, model, city, how it was found, finder city, optional recovery note, and recovery timestamp.
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Lock className="text-pak-teal" size={18} /> 3. What Only the Owner and Admin Can See
                </h3>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Private entry details (<code>phonePrivate</code>):</strong> Owner name, CNIC number, full address (street, town, city), contact number, WhatsApp number, email address, live selfie URL, and proof document URL. Restricted by Firestore security rules to the entry owner and the verified admin account (<span className="text-pak-teal font-semibold">sheikhnayab@gmail.com</span> with verified email).
                  </li>
                  <li>
                    <strong className="text-white">Fake-entry reports (<code>reports</code>):</strong> Including the reporter&apos;s email and UID — readable only by the reporter who submitted the flag and the verified admin.
                  </li>
                  <li>
                    <strong className="text-white">Flagged archive (<code>flagged</code>):</strong> Readable only by the entry owner and the verified admin.
                  </li>
                  <li>
                    <strong className="text-white">Shop alerts (<code>shopAlerts</code>) — Admin Only:</strong> Shop alert submissions are readable, updatable, and deletable <strong>only</strong> by the verified admin (<span className="text-pak-teal font-semibold">sheikhnayab@gmail.com</span>). Shopkeepers cannot read submitted alerts and are never shown the phone owner&apos;s private details.
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Share2 className="text-pak-teal" size={18} /> 4. Third-Party Services That Receive Data
                </h3>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Google Firebase (Auth &amp; Firestore):</strong> Handles Google login and stores database records.
                  </li>
                  <li>
                    <strong className="text-white">Cloudinary:</strong> Receives uploaded proof files (in <code className="text-pak-teal">pakimei/proofs</code>) and live selfie photos (in <code className="text-pak-teal">pakimei/selfies</code>) directly from your browser and returns HTTPS URLs.
                  </li>
                  <li>
                    <strong className="text-white">EmailJS:</strong> Receives confirmation email fields (your email, owner name, phone brand/model, IMEI, city, report type, reference ID, WhatsApp number, date) to send confirmation emails. For shop alerts, if configured, EmailJS sends only the shop details, IMEI, report ID, and reporter email to the admin — <strong>never</strong> the owner&apos;s details. If an error alert template is configured, it may also receive unexpected error details sent to the admin email.
                  </li>
                  <li>
                    <strong className="text-white">Vercel &amp; Vercel Analytics:</strong> Hosts this site and collects aggregate/anonymous site usage analytics (page views and performance metrics).
                  </li>
                  <li>
                    <strong className="text-white">MediaPipe assets via jsDelivr CDN &amp; Google Cloud Storage:</strong> Used only to download the face-detection WebAssembly files and model into your browser. Live camera video frames are processed locally on your device and are <strong>not</strong> sent to MediaPipe or Google; only the final captured selfie JPEG is uploaded to Cloudinary when you submit the form.
                  </li>
                  <li>
                    <strong className="text-white">Google Fonts:</strong> Loads web fonts (Outfit and Plus Jakarta Sans).
                  </li>
                  <li>
                    <strong className="text-white">WhatsApp (only if you click):</strong> Opening a share, confirmation, or &ldquo;Admin ko WhatsApp karein&rdquo; button launches WhatsApp (<code className="text-pak-teal">wa.me</code>) with a pre-filled message (shop alerts include shop details, IMEI, and report ID only — never owner details) that you decide whether to send.
                  </li>
                </ul>
                <p className="mt-3 text-sm text-white/60">
                  We do not sell your personal data.
                </p>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Link2 className="text-pak-teal" size={18} /> 5. How Uploaded Photo Links Can Be Accessed
                </h3>
                <p>
                  Links (URLs) to your live selfie and proof document are stored inside the private <code className="text-pak-teal">phonePrivate</code> record, which only you and the verified admin can read in the database. However, files are uploaded directly from the browser to Cloudinary as direct HTTPS image links. <strong>Anyone who obtains the exact direct Cloudinary URL could open that file</strong> unless access restrictions are separately configured on Cloudinary. Please do not share your proof or selfie links publicly.
                </p>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <HardDrive className="text-pak-teal" size={18} /> 6. Backups
                </h3>
                <p>
                  Yes — admin-only backup collections (<code className="text-pak-teal">phones_legacy_backup</code> and <code className="text-pak-teal">recoveries_legacy_backup</code>) and a <code className="text-pak-teal">trash</code> collection exist in Firestore for safety during data migration. Only the verified admin can access them. Deleting an entry on the website removes the live <code className="text-pak-teal">phones</code> and <code className="text-pak-teal">phonePrivate</code> documents, but <strong>does not automatically remove older backup copies or files already uploaded to Cloudinary.</strong>
                </p>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Trash2 className="text-pak-teal" size={18} /> 7. How to Request Deletion
                </h3>
                <p>
                  You can delete your live entry from the Reported Phones page while logged in. To request full deletion — including any admin-only backup copies and uploaded Cloudinary photos — email <a href="mailto:sheikhnayab@gmail.com" className="text-pak-teal font-bold hover:underline">sheikhnayab@gmail.com</a> from your registered Google email with the IMEI and reference ID (if available).
                </p>
              </div>
            </div>
          </section>

          {/* Roman Urdu Version */}
          <section className="glass rounded-3xl p-8 border border-white/10 shadow-2xl bg-pak-teal/5">
            <div className="flex items-center gap-3 mb-8">
              <Languages className="text-pak-teal" size={24} />
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">Roman Urdu Version</h2>
            </div>

            <div className="space-y-8 text-white/75 leading-relaxed">
              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Database className="text-pak-teal" size={18} /> 1. Hum Kya Data Jama Karte Hain
                </h3>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Registration ki tafseelat:</strong> Pura naam, CNIC number, rabta number, WhatsApp number, maujooda pata (gali, town, shehar), waqiye ki tareekh/waqt, jagah, report ki qism (chori ya gum), IMEI 1 (aur ikhtiyari IMEI 2), brand, model, rang, aur mazeed tafseel.
                  </li>
                  <li>
                    <strong className="text-white">Proof aur Live Selfie:</strong> Police report hai ya nahi (yes/no), proof ki qism (FIR copy, mobile box, ya purchase slip), upload ki gayi proof file, aur front camera se li gayi live selfie.
                  </li>
                  <li>
                    <strong className="text-white">Google Sign-In maloomat:</strong> Google UID, email address, naam, profile photo URL, aur email verification status (Firebase Authentication ke zariye).
                  </li>
                  <li>
                    <strong className="text-white">Fake-entry aur recovery reports:</strong> Agar koi logged-in user kisi entry ko report kare to entry ID, reporter UID, reporter email, wajah aur waqt save hota hai. Agar owner phone milne ki ittila de to brand, model, shehar, kaise mila, milne ka shehar, optional note aur waqt save hota hai.
                  </li>
                  <li>
                    <strong className="text-white">Shop alerts (<code>shopAlerts</code>):</strong> Agar koi verified logged-in user &ldquo;Ye phone meri dukaan par hai&rdquo; form submit kare to report ID, IMEI, reporter UID aur email, dukaan ka naam, contact person, dukaan ka phone number, dukaan ka pata, optional note, status (pending/handled) aur timestamps save hote hain.
                  </li>
                  <li>
                    <strong className="text-white">Browser storage:</strong> Language (<code>pakimei_lang</code>), theme (<code>theme</code>), aakhri feed visit ka waqt, aur daily limit ke liye local timestamps localStorage mein save hote hain. One-time reload aur error alert guards sessionStorage mein hote hain.
                  </li>
                  <li>
                    <strong className="text-white">Technical error alerts (sirf error aanay par aur agar configured ho):</strong> Error ki qism, message, stack trace, page URL, browser user agent, aur zaroorat par mutalqa account/form maloomat.
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Eye className="text-pak-teal" size={18} /> 2. Kya Data Public Hota Hai
                </h3>
                <p className="mb-2">
                  Yeh maloomat public Firestore collections (<code className="text-pak-teal">phones</code> aur <code className="text-pak-teal">recoveries</code>) mein hoti hain aur bina login ke search/read ho sakti hain:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Public phone reports (<code>phones</code>):</strong> Brand, model, rang, shehar, IMEI 1 &amp; IMEI 2 (IMEI se search ke liye; logged-out screen par chhupa hua dikhaya jata hai), report ki qism, tareekh/waqt, jagah, description, police report status, proof ki qism, status, verification flag, creator UID aur timestamps. Agar phone mil jaye to recovery ki tareekh, kaise mila, milne ka shehar aur note.
                  </li>
                  <li>
                    <strong className="text-white">Public recovery records (<code>recoveries</code>):</strong> Phone ID, owner UID, brand, model, shehar, kaise mila, milne ka shehar, optional note aur recovery ka waqt.
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Lock className="text-pak-teal" size={18} /> 3. Sirf Owner Aur Admin Kya Dekh Sakte Hain
                </h3>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Private tafseelat (<code>phonePrivate</code>):</strong> Owner ka naam, CNIC number, mukammal pata, rabta number, WhatsApp number, email address, selfie URL aur proof document URL. Firestore rules ke zariye yeh sirf entry owner aur verified admin (<span className="text-pak-teal font-semibold">sheikhnayab@gmail.com</span>) hi dekh sakte hain.
                  </li>
                  <li>
                    <strong className="text-white">Fake-entry reports (<code>reports</code>):</strong> Ismein reporter ka email aur UID shamil hota hai — yeh sirf report karne walay aur verified admin ke liye readable hai.
                  </li>
                  <li>
                    <strong className="text-white">Flagged archive (<code>flagged</code>):</strong> Sirf entry owner aur verified admin ke liye readable.
                  </li>
                  <li>
                    <strong className="text-white">Shop alerts (<code>shopAlerts</code>) — Sirf Admin:</strong> Shop alerts sirf verified admin (<span className="text-pak-teal font-semibold">sheikhnayab@gmail.com</span>) hi read, update ya delete kar sakta hai. Dukandar alerts wapas nahi parh sakte aur unhein owner ki zati maloomat kabhi nahi dikhayi jati.
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Share2 className="text-pak-teal" size={18} /> 4. Kin Third-Party Services Ko Data Jata Hai
                </h3>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong className="text-white">Google Firebase (Auth &amp; Firestore):</strong> Google login aur database records save karne ke liye.
                  </li>
                  <li>
                    <strong className="text-white">Cloudinary:</strong> Proof files (<code className="text-pak-teal">pakimei/proofs</code>) aur live selfie (<code className="text-pak-teal">pakimei/selfies</code>) aapke browser se seedhi Cloudinary par upload hoti hain.
                  </li>
                  <li>
                    <strong className="text-white">EmailJS:</strong> Tasdeeqi email bhejne ke liye (aapka email, naam, phone brand/model, IMEI, shehar, report ki qism, reference ID, WhatsApp number aur tareekh). Shop alert ke liye (agar configured ho) sirf dukaan ki tafseel, IMEI, report ID aur reporter email admin ko bheji jati hain — owner ki maloomat <strong>kabhi nahi</strong>. Agar error alert template configured ho to unexpected error ki maloomat admin email par bheji ja sakti hain.
                  </li>
                  <li>
                    <strong className="text-white">Vercel &amp; Vercel Analytics:</strong> Website hosting aur anonymous usage analytics (page views waghera) ke liye.
                  </li>
                  <li>
                    <strong className="text-white">MediaPipe (jsDelivr CDN &amp; Google Cloud Storage):</strong> Sirf face-detection model aur WebAssembly files browser mein load karne ke liye. Live camera video aapke browser ke andar hi check hoti hai aur Google ya MediaPipe ko <strong>nahi</strong> bheji jati — sirf aakhri capture hui selfie submit karte waqt Cloudinary par upload hoti hai.
                  </li>
                  <li>
                    <strong className="text-white">Google Fonts:</strong> Fonts (Outfit aur Plus Jakarta Sans) load karne ke liye.
                  </li>
                  <li>
                    <strong className="text-white">WhatsApp (sirf agar aap click karein):</strong> Share, confirmation ya &ldquo;Admin ko WhatsApp karein&rdquo; button dabane par WhatsApp (<code className="text-pak-teal">wa.me</code>) khulta hai jahan message bhejna aap ki marzi hai (shop alert WhatsApp mein sirf dukaan ki tafseel, IMEI aur report ID hoti hai — owner ki maloomat nahi).
                  </li>
                </ul>
                <p className="mt-3 text-sm text-white/60">
                  Hum aapka zati data kisi ko nahi bechtay.
                </p>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Link2 className="text-pak-teal" size={18} /> 5. Upload Ki Gayi Photos Ke Links Tak Rasai
                </h3>
                <p>
                  Aapki live selfie aur proof photo ke URLs <code className="text-pak-teal">phonePrivate</code> mein mehfooz hote hain, jo database mein sirf aap aur verified admin dekh sakte hain. Lekin yeh tasveerein Cloudinary par direct HTTPS links ke taur par upload hoti hain. <strong>Agar kisi ko exact direct Cloudinary link mil jaye to woh tasveer khol sakta hai</strong> jab tak Cloudinary par alag se access restriction na lagayi jaye. Apni tasveeron ke links kisi ke saath share na karein.
                </p>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <HardDrive className="text-pak-teal" size={18} /> 6. Backups
                </h3>
                <p>
                  Haan — data migration ki hifazat ke liye Firestore mein admin-only backups (<code className="text-pak-teal">phones_legacy_backup</code> aur <code className="text-pak-teal">recoveries_legacy_backup</code>) aur aik <code className="text-pak-teal">trash</code> collection mojood hain. Inhein sirf verified admin access kar sakta hai. Website se entry delete karne par live <code className="text-pak-teal">phones</code> aur <code className="text-pak-teal">phonePrivate</code> documents delete ho jate hain, lekin <strong>purane backup records ya Cloudinary par upload ki gayi files khud-ba-khud delete nahi hotin.</strong>
                </p>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-white font-bold text-lg mb-2">
                  <Trash2 className="text-pak-teal" size={18} /> 7. Data Deletion Ki Request Kaise Karein
                </h3>
                <p>
                  Aap login karke Reported Phones page se apni live entry delete kar sakte hain. Mukammal deletion (backup copies aur Cloudinary photos samet) ke liye apne registered email se <a href="mailto:sheikhnayab@gmail.com" className="text-pak-teal font-bold hover:underline">sheikhnayab@gmail.com</a> par IMEI aur Reference ID ke saath email karein.
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-12 text-center text-white/40 text-sm">
          Last updated: December 2026 | PakIMEI (Private Community Service) by Sheikh Nayab
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
