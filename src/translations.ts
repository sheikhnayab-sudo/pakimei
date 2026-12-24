export const translations = {
  en: {
    // Navigation
    nav_home: "Home",
    nav_search: "Search IMEI",
    nav_register: "Register Phone",
    nav_how_it_works: "How It Works",
    nav_feed: "Reported Phones",
    nav_contact: "Contact",
    
    // Home / Hero
    hero_title: "Community IMEI Registry",
    hero_tagline: "Gumshuda Mobile Phone Dhoondein",
    hero_desc: "PakIMEI is a private, free community registry for reporting and checking lost or stolen phones. It does not track phones and is not a government, police, PTA, or official CPLC website.",
    search_placeholder: "Enter 15-digit IMEI number...",
    search_btn: "Check Now",
    
    // Quick Actions
    action_register_title: "Report Stolen",
    action_register_desc: "Lost your phone? Add a report so technicians and buyers can check this IMEI before unlocking or buying.",
    action_register_btn: "Get Started",
    action_guide_title: "Technician Guide",
    action_guide_desc: "Are you a mobile phone repair technician? Learn how to check devices on PakIMEI before unlocking.",
    action_guide_btn: "Learn More",
    
    // Features
    feat_database_title: "Community Database",
    feat_database_desc: "Search user-submitted reports of lost and stolen mobile devices.",
    feat_search_title: "Quick Search",
    feat_search_desc: "Enter an IMEI to check whether a report exists on PakIMEI.",
    feat_logs_title: "Timestamped Entries",
    feat_logs_desc: "Entries are timestamped when saved. Reports are user-submitted and may not be independently verified.",
    
    // Register Page
    reg_title: "Register Theft Report",
    reg_desc: "Provide accurate details to help technicians and buyers check your reported device.",
    reg_group_owner: "Owner Details",
    reg_group_location: "Incident Details",
    reg_group_device: "Device Details",
    reg_label_name: "Owner Full Name",
    reg_placeholder_name: "Enter your name (Min 3 chars)",
    reg_label_nic: "CNIC Number",
    reg_placeholder_nic: "CNIC Number daalen (e.g. 12345-1234567-1)",
    reg_label_contact: "Contact Number",
    reg_placeholder_contact: "03XXXXXXXXX",
    reg_label_whatsapp: "WhatsApp Number",
    reg_same_as_contact: "Same as contact",
    reg_label_address_street: "Street / Gali",
    reg_placeholder_address_street: "House/Gali number",
    reg_label_address_town: "Town / Mohalla",
    reg_placeholder_address_town: "e.g. Orangi, Johar...",
    reg_label_address_city: "City",
    reg_label_date_time: "Loss Date & Time",
    reg_label_loss_location: "Area / Location of loss",
    reg_placeholder_loss_location: "e.g. Bolton Market, Liberty Chowk...",
    reg_label_imei: "IMEI 1 (15-Digits)",
    reg_label_imei2: "IMEI 2 (Optional)",
    reg_label_brand: "Brand",
    reg_label_model: "Model",
    reg_label_color: "Color",
    reg_label_type: "Report Type",
    reg_type_chori: "Chori (Stolen)",
    reg_type_gum: "Gum (Lost)",
    reg_label_desc: "Additional Details",
    reg_placeholder_desc: "Identifying marks, etc...",
    
    // Form Feedback
    reg_submit_btn: "Register Theft Report",
    reg_submitting: "Processing...",
    reg_success: "Theft report registered successfully!",
    reg_error_nic: "CNIC Number 13 digits ka hona chahiye",
    reg_error_imei: "IMEI must be exactly 15 digits",
    reg_error_duplicate_imei: "This IMEI is already registered in our system.",
    reg_error_duplicate_nic: "Maximum reports (2) reached for this CNIC.",
    reg_error_rate_limit: "Daily limit reached. Please try again after 24 hours.",
    reg_error_future_date: "Loss date cannot be in the future.",
    reg_error_generic: "Failed to register report. Please try again.",
    reg_error_offline: "Internet connection check karein (Offline)",
    reg_email_success: "Confirmation email sent! ✉️",
    reg_email_error: "Report saved, but confirmation email failed to send.",
    
    // WhatsApp Modal
    wa_title: "WhatsApp Confirmation",
    wa_desc: "Would you like to send a confirmation record to your WhatsApp number?",
    wa_btn_send: "✅ Open WhatsApp",
    wa_btn_skip: "Skip",
    wa_message_template: "✅ *PakIMEI - Entry Confirm*\n\nAssalam-o-Alaikum {name} bhai!\n\nAapka phone PakIMEI community database mein register ho gaya hai.\n\n📱 *Phone:* {phone}\n🔢 *IMEI:* {imei}\n📍 *City:* {city}\n🆔 *Ref ID:* #{refId}\n\nNote: PakIMEI ek private aur free service hai (government/police/CPLC website nahi hai). Yeh phone track nahi karta aur na hi recovery ki guarantee deta hai. Baraye meharbani police ya CPLC mein bhi report darj karwayein.\n\nWebsite: {url}",
    
    // Search Page
    search_result_title: "IMEI Search Result",
    search_back: "Back to Home",
    search_scanning: "Searching database...",
    search_status_stolen: "REPORTED DEVICE",
    search_status_clear: "NO REPORT FOUND",
    search_reported_on: "Reported on",
    search_device_info: "Device Info",
    search_last_location: "Loss Location",
    search_warning_tech: "NOTICE FOR TECHNICIANS: A user-submitted lost/stolen report exists for this IMEI on PakIMEI (a private community registry). Verify proof of ownership carefully before unlocking or servicing, and contact local police or CPLC if needed.",
    search_clear_msg: "No report was found for this IMEI on PakIMEI. This does NOT guarantee the phone is safe — always check proof of ownership and police/PTA records.",
    search_empty_msg: "Enter a valid 15-digit IMEI number above to check its status.",
    search_report_wrong: "Report a wrong entry",
    
    // Disclaimers
    disclaimer_title: "Important Disclaimer",
    disclaimer_text: "PakIMEI is a private, free service — NOT a government, police, PTA, or official CPLC website. It does NOT track phones and cannot guarantee recovery. Please still report theft to your nearest police station or CPLC.",
    
    // Footer
    footer_copy: "© {year} PakIMEI — Private, Free Community IMEI Registry.",
    footer_sub: "Not a government, police, PTA, or official CPLC website. Does not track phones.",
    
    // Auth
    auth_login: "Login with Google",
    auth_logout: "Logout",
    auth_guest_prompt: "Please login with Google to register a phone report.",
    auth_continue_guest: "Continue as Guest",
    
    // How It Works
    how_step1_title: "Report Theft",
    how_step1_desc: "Owner registers the lost or stolen phone with IMEI, proof document, and details. Always report theft to police or CPLC as well.",
    how_step2_title: "Community Database",
    how_step2_desc: "The entry is saved in the PakIMEI community database so anyone searching that IMEI can see that a report exists.",
    how_step3_title: "Technician Check",
    how_step3_desc: "Before repairing or unlocking, technicians or buyers can search the IMEI on PakIMEI.",
    how_step4_title: "If a Match Is Found",
    how_step4_desc: "If a report matches, technicians or buyers should ask for ownership proof and contact local police or CPLC. Recovery is not guaranteed.",
    how_legal_title: "Important Notice",
    how_legal_desc: "PakIMEI is a private, free community database — not a government, police, PTA, or official CPLC service. It does not track phones or guarantee recovery. Always report theft to police or CPLC and follow Pakistani law regarding IMEI tampering.",
    
    // Feed Page
    feed_title: "📋 Reported Phones — Pakistan",
    feed_subtitle: "User-submitted reports on this community registry.",
    feed_login_prompt: "Log in with Google to view additional device details. Owner personal info stays private to the owner and admin.",
    feed_empty: "No entries yet. Be the first to register a lost or stolen device!",
    feed_load_more: "Load More",
    feed_registered_by: "Registered by",
    feed_loss_date: "Date of Incident",
    feed_imei_masked: "IMEI Masked",
    feed_badge_new: "New"
  },
  ur: {
    // Navigation
    nav_home: "Home",
    nav_search: "IMEI Search",
    nav_register: "Phone Register Karein",
    nav_how_it_works: "Kaam Kaise Karta Hai",
    nav_feed: "Tamaam Entries",
    nav_contact: "Rabta",
    
    // Home / Hero
    hero_title: "Community IMEI Registry",
    hero_tagline: "Gumshuda Mobile Phone Dhoondein",
    hero_desc: "PakIMEI aik private aur free community registry hai jahan gumshuda ya chori shuda phone report aur check kiye ja sakte hain. Yeh phone track nahi karta aur na hi koi sarkari, police, PTA ya official CPLC website hai.",
    search_placeholder: "15-hindo ka IMEI number likhein...",
    search_btn: "Abhi Check Karein",
    
    // Quick Actions
    action_register_title: "Chori Report Karein",
    action_register_desc: "Kya aapka phone chori ya gum ho gaya hai? Is community registry mein report darj karein takay technicians aur khareedar IMEI check kar sakein.",
    action_register_btn: "Shuru Karein",
    action_guide_title: "Technician Guide",
    action_guide_desc: "Kya aap mobile repair technician hain? Unlock karne se pehle PakIMEI par phone check karna seekhein.",
    action_guide_btn: "Mazeed Janiye",
    
    // Features
    feat_database_title: "Community Database",
    feat_database_desc: "Users ki taraf se darj shuda gumshuda aur chori shuda phones ki reports search karein.",
    feat_search_title: "Fori Search",
    feat_search_desc: "IMEI likhein aur dekhein ke PakIMEI par koi report mojood hai ya nahi.",
    feat_logs_title: "Timestamped Entries",
    feat_logs_desc: "Har entry save hone ke waqt timestamp ki jati hai. Yeh reports users ki taraf se hoti hain aur zaroori nahi ke alag se verify hon.",
    
    // Register Page
    reg_title: "Chori Ki Report Darj Karein",
    reg_desc: "Sahi tafseelat dein takay technicians aur khareedar aapki report ko check kar sakein.",
    reg_group_owner: "Maalik Ki Tafseel",
    reg_group_location: "Waqiye Ki Tafseel",
    reg_group_device: "Phone Ki Tafseel",
    reg_label_name: "Maalik Ka Pura Naam",
    reg_placeholder_name: "Apna naam likhein (Kam az kam 3 huroof)",
    reg_label_nic: "CNIC Number",
    reg_placeholder_nic: "CNIC Number daalen (e.g. 12345-1234567-1)",
    reg_label_contact: "Rabta Number",
    reg_placeholder_contact: "03XXXXXXXXX",
    reg_label_whatsapp: "WhatsApp Number",
    reg_same_as_contact: "Rabta number jaisa",
    reg_label_address_street: "Gali / Street",
    reg_placeholder_address_street: "Ghar ya gali number",
    reg_label_address_town: "Town / Mohalla",
    reg_placeholder_address_town: "Maslan Orangi, Johar...",
    reg_label_address_city: "Shehar",
    reg_label_date_time: "Waqiye Ka Din aur Waqt",
    reg_label_loss_location: "Waqiye Ki Jagah / Ilaqa",
    reg_placeholder_loss_location: "Maslan Bolton Market, Liberty Chowk...",
    reg_label_imei: "IMEI 1 (15-Hinde)",
    reg_label_imei2: "IMEI 2 (Ikhtiyari)",
    reg_label_brand: "Brand",
    reg_label_model: "Model",
    reg_label_color: "Rang (Color)",
    reg_label_type: "Report Ki Qism",
    reg_type_chori: "Chori (Stolen)",
    reg_type_gum: "Gum (Lost)",
    reg_label_desc: "Mazeed Tafseelat",
    reg_placeholder_desc: "Koi makhsoos nishani, waghaira...",
    
    // Form Feedback
    reg_submit_btn: "Report Darj Karein",
    reg_submitting: "Processing...",
    reg_success: "Chori ki report kamyabi se darj hogayi!",
    reg_error_nic: "CNIC Number 13 digits ka hona chahiye",
    reg_error_imei: "IMEI pure 15 hindo ka hona chahiye",
    reg_error_duplicate_imei: "Yeh IMEI pehle se hamaray system mein darj hai.",
    reg_error_duplicate_nic: "Is CNIC se pehle hi 2 reports darj hain.",
    reg_error_rate_limit: "Aaj ki limit khatam hogayi. 24 ghantay baad koshish karein.",
    reg_error_future_date: "Waqiye ki tareekh mustaqbil ki nahi hosakti.",
    reg_error_generic: "Report darj nahi hosaki. Dubara koshish karein.",
    reg_error_offline: "Internet connection check karein (Offline)",
    reg_email_success: "Tasdeeqi email bhej di gayi hai! ✉️",
    reg_email_error: "Report darj hogayi hai, lekin tasdeeqi email nahi bheji jasaki.",
    
    // WhatsApp Modal
    wa_title: "WhatsApp Tasdeeq",
    wa_desc: "Kya aap apnay WhatsApp number par tasdeeqi message bhejna chahte hain?",
    wa_btn_send: "✅ WhatsApp Kholein",
    wa_btn_skip: "Skip",
    wa_message_template: "✅ *PakIMEI - Entry Confirm*\n\nAssalam-o-Alaikum {name} bhai!\n\nAapka phone PakIMEI community database mein register ho gaya hai.\n\n📱 *Phone:* {phone}\n🔢 *IMEI:* {imei}\n📍 *City:* {city}\n🆔 *Ref ID:* #{refId}\n\nNote: PakIMEI ek private aur free service hai (government/police/CPLC website nahi hai). Yeh phone track nahi karta aur na hi recovery ki guarantee deta hai. Baraye meharbani police ya CPLC mein bhi report darj karwayein.\n\nWebsite: {url}",
    
    // Search Page
    search_result_title: "IMEI Search Ka Natija",
    search_back: "Wapis Home Per",
    search_scanning: "Database check ho raha hai...",
    search_status_stolen: "REPORTED PHONE",
    search_status_clear: "KOI REPORT NAHI MILI",
    search_reported_on: "Report ki tareekh",
    search_device_info: "Phone Ki Tafseel",
    search_last_location: "Waqiye Ki Jagah",
    search_warning_tech: "TECHNICIANS KE LIYE NOTICE: Is IMEI ke khilaf PakIMEI (private community registry) par aik user report mojood hai. Unlock ya repair se pehle milkiyat ka saboot check karein aur zaroorat par police ya CPLC se rabta karein.",
    search_clear_msg: "PakIMEI mein is IMEI ki koi report nahi mili. Iska matlab yeh nahi ke phone bilkul safe hai — hamesha milkiyat ka saboot aur police/PTA record bhi check karein.",
    search_empty_msg: "Upar 15-hindo ka IMEI likh kar check karein.",
    search_report_wrong: "Ghalat entry report karein",
    
    // Disclaimers
    disclaimer_title: "Aham Wazaahat (Disclaimer)",
    disclaimer_text: "PakIMEI aik private aur free service hai — yeh sarkari, police, PTA ya official CPLC website NAHI hai. Yeh phone track NAHI karta aur na hi phone wapas milne ki guarantee deta hai. Baraye meharbani chori ki report police station ya CPLC mein zaroor darj karwayein.",
    
    // Footer
    footer_copy: "© {year} PakIMEI — Private aur Free Community IMEI Registry.",
    footer_sub: "Sarkari, police, PTA ya official CPLC website nahi hai. Yeh phone track nahi karta.",
    
    // Auth
    auth_login: "Google se Login Karein",
    auth_logout: "Logout",
    auth_guest_prompt: "Phone report register karne ke liye Google se login karein.",
    auth_continue_guest: "Guest ke taur par jari rakhein",
    
    // How It Works
    how_step1_title: "Chori Report Karein",
    how_step1_desc: "Phone ka maalik IMEI aur proof ke saath report darj karta hai. Police ya CPLC mein bhi report zaroor karwayein.",
    how_step2_title: "Community Database",
    how_step2_desc: "Report PakIMEI ke community database mein save ho jati hai takay IMEI search karne walay dekh sakein ke report darj hai.",
    how_step3_title: "Technician Check",
    how_step3_desc: "Repair ya unlock karne se pehle technician ya khareedar PakIMEI par IMEI check kar sakte hain.",
    how_step4_title: "Agar Record Mil Jaye",
    how_step4_desc: "Record milnay per milkiyat ka saboot maangein aur qareebi police ya CPLC se rabta karein. Phone wapas milne ki guarantee nahi hai.",
    how_legal_title: "Aham Notice",
    how_legal_desc: "PakIMEI aik private aur free community database hai — yeh sarkari, police, PTA ya official CPLC service nahi hai. Yeh phone track nahi karta aur na hi recovery ki guarantee deta hai. Chori ki report hamesha police ya CPLC mein bhi darj karwayein.",
    
    // Feed Page
    feed_title: "📋 Reported Phones — Pakistan",
    feed_subtitle: "Is community registry par users ki taraf se darj shuda entries.",
    feed_login_prompt: "Mazeed device details dekhne ke liye Google se login karein. Owner ka zati data sirf owner aur admin ke liye mehdood rehta hai.",
    feed_empty: "Abhi tak koi entry nahi hui. Pehle register karne wale banein!",
    feed_load_more: "Mazeed Dikhein",
    feed_registered_by: "Registered by",
    feed_loss_date: "Chori ki Tarikh",
    feed_imei_masked: "IMEI Masked",
    feed_badge_new: "New"
  }
};
