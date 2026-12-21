import type { Lang } from '../types';

export type ExtraMessages = {
  settings: {
    title: string;
    subtitle: string;
    gymName: string;
    gymNameHi: string;
    logoUrl: string;
    logoUrlHint: string;
    ownerPhone: string;
    address: string;
    receiptFooter: string;
    receiptFooterHint: string;
    save: string;
    saving: string;
    saved: string;
  };
  extend: {
    button: string;
    title: string;
    subtitle: string;
    quickDays: string;
    customDays: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    preview: string;
    confirm: string;
    saving: string;
    successTitle: string;
    successBody: string;
    sendWhatsApp: string;
    historyTitle: string;
    historyEmpty: string;
    colDate: string;
    colDays: string;
    colChange: string;
    colReason: string;
  };
  collect: {
    button: string;
    title: string;
    subtitle: string;
    membershipLabel: string;
    amountLabel: string;
    maxHint: string;
    dateLabel: string;
    modeLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    submit: string;
    submitting: string;
    receiptTitle: string;
    receiptSubtitle: string;
    sendReceipt: string;
    fullCleared: string;
  };
  voidPay: {
    button: string;
    title: string;
    subtitle: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    confirm: string;
    submitting: string;
    success: string;
    badge: string;
  };
  dues: {
    title: string;
    subtitle: string;
    filterActive: string;
    filterExpired: string;
    filterInactive: string;
    empty: string;
    totalShown: string;
    colMember: string;
    colPlan: string;
    colFee: string;
    colPaid: string;
    colDue: string;
    colStatus: string;
  };
  collections: {
    title: string;
    subtitle: string;
    from: string;
    to: string;
    apply: string;
    presetToday: string;
    presetYesterday: string;
    presetThisWeek: string;
    presetThisMonth: string;
    presetLastMonth: string;
    presetCustom: string;
    totalCollected: string;
    paymentCount: string;
    byModeTitle: string;
    dailyTitle: string;
    paymentsTitle: string;
    exportCsv: string;
    empty: string;
    colDate: string;
    colMember: string;
    colAmount: string;
    colMode: string;
    colNote: string;
    colCount: string;
    noteIncludesInactive: string;
  };
  dashboardExtra: {
    inactiveCard: string;
    todayCollection: string;
    monthCollection: string;
    duesBreakdown: string;
    inactiveUnpaid: string;
  };
};

const en: ExtraMessages = {
  settings: {
    title: 'Gym Settings',
    subtitle: 'Update your gym name, branding, contact details, and receipt message.',
    gymName: 'Gym Name (English)',
    gymNameHi: 'Gym Name (Hindi, Optional)',
    logoUrl: 'Logo URL (Optional)',
    logoUrlHint: 'Public https:// image URL shown in the header.',
    ownerPhone: 'Owner Phone (Optional)',
    address: 'Gym Address (Optional)',
    receiptFooter: 'Receipt Footer (Optional)',
    receiptFooterHint: 'Added at the bottom of WhatsApp payment receipts.',
    save: 'Save Settings',
    saving: 'Saving...',
    saved: 'Settings saved.',
  },
  extend: {
    button: 'Extend',
    title: 'Extend Membership',
    subtitle: 'Add extra days to this membership and log the change automatically.',
    quickDays: 'Quick Select',
    customDays: 'Custom Days (1–365)',
    reasonLabel: 'Reason (Optional)',
    reasonPlaceholder: 'e.g. Absent, medical leave, festival break',
    preview: 'End Date Preview',
    confirm: 'Confirm Extension',
    saving: 'Extending...',
    successTitle: 'Membership Extended!',
    successBody: 'Extended by {days} days. New end date: {date}.',
    sendWhatsApp: 'Send on WhatsApp',
    historyTitle: 'Extension History',
    historyEmpty: 'No extensions recorded yet.',
    colDate: 'Recorded (IST)',
    colDays: 'Days',
    colChange: 'Old → New End Date',
    colReason: 'Reason',
  },
  collect: {
    button: 'Collect payment',
    title: 'Collect Payment',
    subtitle: 'Record a full or partial payment against an outstanding due.',
    membershipLabel: 'Membership',
    amountLabel: 'Amount Received (₹)',
    maxHint: 'Maximum payable: {max}',
    dateLabel: 'Payment Date (IST)',
    modeLabel: 'Payment Mode',
    noteLabel: 'Note (Optional)',
    notePlaceholder: 'e.g. Balance cleared via GPay',
    submit: 'Save Payment',
    submitting: 'Saving...',
    receiptTitle: 'Payment Saved!',
    receiptSubtitle: 'Receipt message is ready to send on WhatsApp.',
    sendReceipt: 'Send receipt on WhatsApp',
    fullCleared: 'Full fee is now cleared!',
  },
  voidPay: {
    button: 'Void',
    title: 'Void Payment',
    subtitle: 'This payment of {amount} stays visible in history, but will be excluded from dues and collections.',
    reasonLabel: 'Reason (Optional)',
    reasonPlaceholder: 'e.g. Duplicate entry, wrong amount',
    confirm: 'Void Payment',
    submitting: 'Voiding...',
    success: 'Payment marked as voided.',
    badge: 'Voided',
  },
  dues: {
    title: 'Pending Dues',
    subtitle: 'Members with unpaid balances, sorted from highest due to lowest.',
    filterActive: 'Active',
    filterExpired: 'Expired / Overdue',
    filterInactive: 'Inactive',
    empty: 'No pending dues in this category.',
    totalShown: 'Total in view',
    colMember: 'Member',
    colPlan: 'Plan',
    colFee: 'Fee',
    colPaid: 'Paid',
    colDue: 'Due',
    colStatus: 'Status',
  },
  collections: {
    title: 'Collections Report',
    subtitle: 'All valid payments received in the selected IST date range (voided excluded).',
    from: 'From',
    to: 'To',
    apply: 'Apply',
    presetToday: 'Today',
    presetYesterday: 'Yesterday',
    presetThisWeek: 'This week',
    presetThisMonth: 'This month',
    presetLastMonth: 'Last month',
    presetCustom: 'Custom',
    totalCollected: 'Total Collected',
    paymentCount: 'Payments',
    byModeTitle: 'By Payment Mode',
    dailyTitle: 'Per-Day Totals',
    paymentsTitle: 'Payments List',
    exportCsv: 'Export CSV',
    empty: 'No valid payments found in this date range.',
    colDate: 'Date',
    colMember: 'Member',
    colAmount: 'Amount',
    colMode: 'Mode',
    colNote: 'Note',
    colCount: 'Count',
    noteIncludesInactive: 'Note: Payments from inactive members are included because the money was collected. Voided payments are excluded.',
  },
  dashboardExtra: {
    inactiveCard: 'Inactive Members',
    todayCollection: "Today's Collection",
    monthCollection: "This Month's Collection",
    duesBreakdown: 'Active {active}, Expired/Overdue {overdue}',
    inactiveUnpaid: "Inactive members' unpaid: {amount}",
  },
};

const hi: ExtraMessages = {
  settings: {
    title: 'जिम सेटिंग्स',
    subtitle: 'अपने जिम का नाम, लोगो, संपर्क जानकारी और रसीद संदेश अपडेट करें।',
    gymName: 'जिम का नाम (English)',
    gymNameHi: 'जिम का नाम (हिन्दी, वैकल्पिक)',
    logoUrl: 'लोगो URL (वैकल्पिक)',
    logoUrlHint: 'हेडर में दिखाने के लिए https:// इमेज लिंक।',
    ownerPhone: 'ओनर फोन (वैकल्पिक)',
    address: 'जिम का पता (वैकल्पिक)',
    receiptFooter: 'रसीद फ़ुटर (वैकल्पिक)',
    receiptFooterHint: 'व्हाट्सएप भुगतान रसीद के अंत में जोड़ा जाता है।',
    save: 'सेटिंग्स सहेजें',
    saving: 'सहेजा जा रहा है...',
    saved: 'सेटिंग्स सहेज दी गईं।',
  },
  extend: {
    button: 'बढ़ाएँ',
    title: 'मेंबरशिप बढ़ाएँ',
    subtitle: 'इस मेंबरशिप में अतिरिक्त दिन जोड़ें और बदलाव का रिकॉर्ड रखें।',
    quickDays: 'त्वरित चयन',
    customDays: 'अन्य दिन (1–365)',
    reasonLabel: 'कारण (वैकल्पिक)',
    reasonPlaceholder: 'जैसे: अनुपस्थित, बीमारी, छुट्टी',
    preview: 'नई समाप्ति तिथि प्रीव्यू',
    confirm: 'विस्तार पक्का करें',
    saving: 'बढ़ाया जा रहा है...',
    successTitle: 'मेंबरशिप बढ़ा दी गई!',
    successBody: '{days} दिन बढ़ाए गए। नई समाप्ति तिथि: {date}।',
    sendWhatsApp: 'व्हाट्सएप पर भेजें',
    historyTitle: 'विस्तार इतिहास (Extension History)',
    historyEmpty: 'अभी कोई विस्तार दर्ज नहीं है।',
    colDate: 'दर्ज समय (IST)',
    colDays: 'दिन',
    colChange: 'पुरानी → नई तिथि',
    colReason: 'कारण',
  },
  collect: {
    button: 'भुगतान लें',
    title: 'बकाया भुगतान लें',
    subtitle: 'पूरा या आंशिक भुगतान दर्ज करें।',
    membershipLabel: 'मेंबरशिप',
    amountLabel: 'प्राप्त राशि (₹)',
    maxHint: 'अधिकतम देय: {max}',
    dateLabel: 'भुगतान तिथि (IST)',
    modeLabel: 'भुगतान का तरीका',
    noteLabel: 'नोट (वैकल्पिक)',
    notePlaceholder: 'जैसे: GPay से बकाया जमा',
    submit: 'भुगतान सहेजें',
    submitting: 'सहेजा जा रहा है...',
    receiptTitle: 'भुगतान सहेजा गया!',
    receiptSubtitle: 'व्हाट्सएप रसीद भेजने के लिए तैयार है।',
    sendReceipt: 'व्हाट्सएप पर रसीद भेजें',
    fullCleared: 'पूरी फीस जमा हो चुकी है!',
  },
  voidPay: {
    button: 'रद्द करें',
    title: 'भुगतान रद्द (Void) करें',
    subtitle: '{amount} का यह भुगतान इतिहास में दिखेगा, लेकिन बकाया और कलेक्शन रिपोर्ट से बाहर रहेगा।',
    reasonLabel: 'कारण (वैकल्पिक)',
    reasonPlaceholder: 'जैसे: डबल एंट्री, गलत राशि',
    confirm: 'भुगतान रद्द करें',
    submitting: 'रद्द हो रहा है...',
    success: 'भुगतान रद्द (Void) कर दिया गया।',
    badge: 'रद्द (Void)',
  },
  dues: {
    title: 'बकाया फीस',
    subtitle: 'जिन सदस्यों पर बकाया है (सबसे ज़्यादा बकाया पहले)।',
    filterActive: 'सक्रिय',
    filterExpired: 'समाप्त / ओवरड्यू',
    filterInactive: 'निष्क्रिय',
    empty: 'इस श्रेणी में कोई बकाया नहीं है।',
    totalShown: 'कुल बकाया',
    colMember: 'सदस्य',
    colPlan: 'प्लान',
    colFee: 'फीस',
    colPaid: 'जमा',
    colDue: 'बकाया',
    colStatus: 'स्थिति',
  },
  collections: {
    title: 'कलेक्शन रिपोर्ट',
    subtitle: 'चुनी गई IST तिथियों में प्राप्त सभी वैध भुगतान (Void को छोड़कर)।',
    from: 'से',
    to: 'तक',
    apply: 'लागू करें',
    presetToday: 'आज',
    presetYesterday: 'कल',
    presetThisWeek: 'इस सप्ताह',
    presetThisMonth: 'इस महीने',
    presetLastMonth: 'पिछले महीने',
    presetCustom: 'कस्टम',
    totalCollected: 'कुल कलेक्शन',
    paymentCount: 'भुगतान संख्या',
    byModeTitle: 'भुगतान के तरीके अनुसार',
    dailyTitle: 'दैनिक कलेक्शन',
    paymentsTitle: 'भुगतान सूची',
    exportCsv: 'CSV डाउनलोड',
    empty: 'इन तिथियों में कोई वैध भुगतान नहीं मिला।',
    colDate: 'तिथि',
    colMember: 'सदस्य',
    colAmount: 'राशि',
    colMode: 'तरीका',
    colNote: 'नोट',
    colCount: 'संख्या',
    noteIncludesInactive: 'नोट: निष्क्रिय सदस्यों के पुराने भुगतान भी इसमें शामिल हैं। Void किए गए भुगतान शामिल नहीं हैं।',
  },
  dashboardExtra: {
    inactiveCard: 'निष्क्रिय सदस्य',
    todayCollection: 'आज का कलेक्शन',
    monthCollection: 'इस महीने का कलेक्शन',
    duesBreakdown: 'सक्रिय {active}, समाप्त/ओवरड्यू {overdue}',
    inactiveUnpaid: 'निष्क्रिय सदस्यों का बकाया: {amount}',
  },
};

export function getExtraMessages(lang: Lang): ExtraMessages {
  return lang === 'hi' ? hi : en;
}
