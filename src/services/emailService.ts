import emailjs from '@emailjs/browser';

interface EmailData {
  userEmail: string;
  ownerName: string;
  brand: string;
  model: string;
  imei: string;
  address: {
    city: string;
  };
  reportType: string;
  refId: string;
  whatsappNumber: string;
}

export const sendConfirmationEmail = async (data: EmailData) => {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  console.log('--- EmailJS Debug Info ---');
  console.log('Service ID:', serviceId ? 'Present' : 'MISSING');
  console.log('Template ID:', templateId ? 'Present' : 'MISSING');
  console.log('Public Key:', publicKey ? 'Present' : 'MISSING');
  console.log('Sending email to:', data.userEmail);

  if (!serviceId || !templateId || !publicKey) {
    console.error('EmailJS environment variables are missing!');
    throw new Error('EmailJS configuration missing');
  }

  const templateParams = {
    to_email: data.userEmail,
    owner_name: data.ownerName,
    phone_model: `${data.brand} ${data.model}`,
    imei: data.imei,
    city: data.address.city,
    report_type: data.reportType,
    ref_id: data.refId,
    whatsapp: data.whatsappNumber,
    submission_date: (() => {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yyyy = now.getFullYear();
      return `${dd}-${mm}-${yyyy}`;
    })(),
  };

  console.log('EmailJS Params:', templateParams);
  
  try {
    const result = await emailjs.send(
      serviceId,
      templateId,
      templateParams,
      publicKey
    );
    console.log('EmailJS Success:', result.status, result.text);
    return result;
  } catch (error) {
    console.error('EmailJS Error:', error);
    throw error;
  }
};

export interface ErrorAlertData {
  errorType: string;
  errorMessage: string;
  errorStack?: string;
  userEmail?: string;
  userId?: string;
  additionalContext?: string;
}

const ERROR_ALERT_SENT_KEY = 'pakimei-error-alert-sent';
const BOT_USER_AGENT_REGEX = /bot|crawler|spider|crawling|slurp|duckduckbot|baiduspider|yandex|bingpreview|facebookexternalhit|facebot|twitterbot|linkedinbot|headlesschrome|lighthouse|pagespeed|phantomjs|puppeteer|playwright|selenium/i;
let errorAlertSentInMemory = false;

export const sendErrorAlertEmail = async (data: ErrorAlertData) => {
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (BOT_USER_AGENT_REGEX.test(userAgent)) {
    return;
  }

  if (errorAlertSentInMemory) {
    return;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(ERROR_ALERT_SENT_KEY)) {
      errorAlertSentInMemory = true;
      return;
    }
  } catch {
    // Fall back to in-memory guard if sessionStorage is unavailable
  }

  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_ERROR_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  const adminEmail = 'sheikhnayab@gmail.com';

  if (!serviceId || !templateId || !publicKey) {
    console.warn('EmailJS error alert template is not configured; skipping remote error email dispatch.');
    return;
  }

  errorAlertSentInMemory = true;
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(ERROR_ALERT_SENT_KEY, '1');
    }
  } catch {
    // In-memory guard remains active for this page load
  }

  const templateParams = {
    to_email: adminEmail,
    error_type: data.errorType,
    error_message: data.errorMessage,
    error_stack: data.errorStack || 'N/A',
    user_email: data.userEmail || 'Guest / Unauthenticated',
    user_id: data.userId || 'Guest',
    additional_context: data.additionalContext || 'None',
    timestamp: new Date().toISOString(),
  };

  try {
    const result = await emailjs.send(
      serviceId,
      templateId,
      templateParams,
      publicKey
    );
    console.log('✅ Error Alert Email Dispatched Successfully:', result.status);
    return result;
  } catch (error) {
    console.error('❌ Failed to route error alert email remotely:', error);
  }
};

export interface ShopAlertEmailData {
  reportId: string;
  imei: string;
  shopName: string;
  contactPerson: string;
  phone: string;
  shopAddress: string;
  note: string;
  reporterEmail: string;
}

export const sendShopAlertEmail = async (data: ShopAlertEmailData): Promise<boolean> => {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_SHOP_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  const adminEmail = 'sheikhnayab@gmail.com';

  if (!serviceId || !templateId || !publicKey) {
    console.warn('EmailJS shop alert template is not configured; skipping shop alert email dispatch.');
    return false;
  }

  // Strictly shop details + IMEI + report ID only (NEVER owner details)
  const templateParams = {
    to_email: adminEmail,
    report_id: data.reportId,
    imei: data.imei,
    shop_name: data.shopName,
    contact_person: data.contactPerson,
    shop_phone: data.phone,
    shop_address: data.shopAddress,
    note: data.note || 'None',
    reporter_email: data.reporterEmail,
    submitted_at: new Date().toISOString(),
  };

  try {
    await emailjs.send(serviceId, templateId, templateParams, publicKey);
    return true;
  } catch (error) {
    console.error('Failed to send shop alert email:', error);
    return false;
  }
};

