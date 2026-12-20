import type { Lang, MessageKind, PaymentMode, PersonStatus } from '../types';

/**
 * Bilingual UI dictionary (English + Hindi).
 * Default language for first-time visitors is English ('en').
 */
export const DEFAULT_LANG: Lang = 'en';
export const LANG_COOKIE_NAME = 'gymsathi_lang';

export type Messages = {
  appTagline: string;
  langSwitchTo: string;
  common: {
    loading: string;
    save: string;
    saving: string;
    cancel: string;
    close: string;
    search: string;
    actions: string;
    all: string;
    yes: string;
    no: string;
    none: string;
    back: string;
    edit: string;
    add: string;
    errorGeneric: string;
    saved: string;
    daysLeft: string;
    expiredAgo: string;
    endsToday: string;
    trialEndsToday: string;
    trialEnded: string;
    monthSingular: string;
    monthPlural: string;
    required: string;
    optional: string;
    viewDetails: string;
  };
  home: {
    title: string;
    subtitle: string;
    inquiryCardTitle: string;
    inquiryCardDesc: string;
    inquiryCta: string;
    adminCardTitle: string;
    adminCardDesc: string;
    adminCta: string;
  };
  nav: {
    dashboard: string;
    inquiries: string;
    members: string;
    plans: string;
    publicForm: string;
    logout: string;
  };
  login: {
    title: string;
    subtitle: string;
    email: string;
    password: string;
    submit: string;
    submitting: string;
    invalid: string;
    rateLimited: string;
    backHome: string;
  };
  inquiry: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    mobileLabel: string;
    mobilePlaceholder: string;
    mobileHint: string;
    dobLabel: string;
    addressLabel: string;
    addressPlaceholder: string;
    languageLabel: string;
    languageHi: string;
    languageEn: string;
    aadhaarLabel: string;
    aadhaarPlaceholder: string;
    aadhaarHint: string;
    consentText: string;
    submit: string;
    submitting: string;
    thankYouTitle: string;
    thankYouBody: string;
    thankYouCode: string;
    duplicateTitle: string;
    duplicateBody: string;
    submitAnother: string;
    rateLimited: string;
    privacyNote: string;
  };
  fieldErrors: Record<string, string>;
  statuses: Record<PersonStatus, string>;
  paymentModes: Record<PaymentMode, string>;
  messageKinds: Record<MessageKind, string>;
  dashboard: {
    title: string;
    subtitle: string;
    todayLabel: string;
    newInquiries: string;
    activeTrials: string;
    activeMembers: string;
    expiringSoon: string;
    totalDues: string;
    remindersTitle: string;
    remindersDesc: string;
    runDryRun: string;
    running: string;
    dryRunResult: string;
    dryRunEmpty: string;
    quickActions: string;
    viewInquiries: string;
    viewExpiring: string;
    viewDues: string;
    managePlans: string;
    tableKind: string;
    tableMember: string;
    tableTemplate: string;
    tableStatus: string;
  };
  inquiriesPage: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    addInquiry: string;
    addInquiryTitle: string;
    empty: string;
    startTrial: string;
    startingTrial: string;
    trialStarted: string;
    makeMember: string;
    colCode: string;
    colName: string;
    colMobile: string;
    colStatus: string;
    colTrial: string;
    colLang: string;
    colCreated: string;
    inquiryCreated: string;
    duplicateAdmin: string;
    aadhaarShort: string;
  };
  makeMemberDialog: {
    title: string;
    renewTitle: string;
    subtitle: string;
    planLabel: string;
    noPlans: string;
    startDateLabel: string;
    endDatePreview: string;
    totalFeeLabel: string;
    firstPaymentLabel: string;
    modeLabel: string;
    duePreview: string;
    submit: string;
    renewSubmit: string;
    submitting: string;
    success: string;
  };
  membersPage: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    filterExpiring: string;
    filterDues: string;
    filterExpired: string;
    exportCsv: string;
    empty: string;
    colCode: string;
    colName: string;
    colMobile: string;
    colPlan: string;
    colDates: string;
    colFee: string;
    colPaid: string;
    colDue: string;
    colDaysLeft: string;
  };
  memberDetail: {
    backToMembers: string;
    personalDetails: string;
    memberCode: string;
    mobile: string;
    dob: string;
    address: string;
    language: string;
    aadhaarLast4: string;
    consent: string;
    status: string;
    renewButton: string;
    membershipHistory: string;
    noMemberships: string;
    paymentHistory: string;
    noPayments: string;
    addPaymentTitle: string;
    selectMembership: string;
    amountLabel: string;
    paidOnLabel: string;
    modeLabel: string;
    addPaymentSubmit: string;
    addingPayment: string;
    paymentAdded: string;
    messageLog: string;
    noMessages: string;
    colMembership: string;
    colKind: string;
    colSentAt: string;
    colStatus: string;
    msgSent: string;
    msgFailed: string;
  };
  plansPage: {
    title: string;
    subtitle: string;
    addPlan: string;
    editPlan: string;
    nameLabel: string;
    namePlaceholder: string;
    monthsLabel: string;
    feeLabel: string;
    empty: string;
    duplicateName: string;
    planSaved: string;
  };
};

const en: Messages = {
  appTagline: 'Simple Gym Management',
  langSwitchTo: 'हिन्दी',
  common: {
    loading: 'Loading...',
    save: 'Save',
    saving: 'Saving...',
    cancel: 'Cancel',
    close: 'Close',
    search: 'Search',
    actions: 'Actions',
    all: 'All',
    yes: 'Yes',
    no: 'No',
    none: '—',
    back: 'Back',
    edit: 'Edit',
    add: 'Add',
    errorGeneric: 'Something went wrong. Please try again.',
    saved: 'Saved.',
    daysLeft: '{n} days left',
    expiredAgo: 'Expired {n}d ago',
    endsToday: 'Ends today',
    trialEndsToday: 'Trial ends today',
    trialEnded: 'Trial ended ({n}d ago)',
    monthSingular: 'month',
    monthPlural: 'months',
    required: 'Required',
    optional: 'Optional',
    viewDetails: 'Details',
  },
  home: {
    title: 'Welcome to {gym}',
    subtitle: 'Manage inquiries, trials, memberships, fees, and WhatsApp reminders in one place.',
    inquiryCardTitle: 'New Member Inquiry',
    inquiryCardDesc: 'Fill out the quick registration form to book a gym visit or free trial.',
    inquiryCta: 'Open Inquiry Form',
    adminCardTitle: 'Admin Panel',
    adminCardDesc: 'Sign in to manage inquiries, members, payments, plans, and reminders.',
    adminCta: 'Admin Login',
  },
  nav: {
    dashboard: 'Dashboard',
    inquiries: 'Inquiries & Trials',
    members: 'Members',
    plans: 'Plans',
    publicForm: 'Public Form',
    logout: 'Logout',
  },
  login: {
    title: 'Admin Login',
    subtitle: 'Sign in to manage {gym}.',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in',
    submitting: 'Signing in...',
    invalid: 'Invalid email or password.',
    rateLimited: 'Too many login attempts. Please wait a few minutes and try again.',
    backHome: 'Back to home',
  },
  inquiry: {
    title: 'Join {gym}',
    subtitle: 'Share your details and our team will contact you shortly.',
    nameLabel: 'Full Name',
    namePlaceholder: 'e.g. Amit Sharma',
    mobileLabel: 'Mobile Number',
    mobilePlaceholder: '98765 43210',
    mobileHint: '10-digit Indian WhatsApp number',
    dobLabel: 'Date of Birth',
    addressLabel: 'Address',
    addressPlaceholder: 'House/flat, street, area, city',
    languageLabel: 'Preferred Language for Messages',
    languageHi: 'Hindi (हिन्दी)',
    languageEn: 'English',
    aadhaarLabel: 'Aadhaar Last 4 Digits (Optional)',
    aadhaarPlaceholder: 'e.g. 1234',
    aadhaarHint: 'Do NOT enter your full 12-digit Aadhaar number. Only the last 4 digits are accepted.',
    consentText:
      'I agree to share my name, mobile number, date of birth, address, preferred language, and optional last 4 digits of Aadhaar so the gym can manage my inquiry/membership and send reminders on WhatsApp.',
    submit: 'Submit Inquiry',
    submitting: 'Submitting...',
    thankYouTitle: 'Thank you!',
    thankYouBody: 'Your inquiry has been saved. Our team will reach out to you on WhatsApp soon.',
    thankYouCode: 'Reference ID',
    duplicateTitle: 'Already registered!',
    duplicateBody:
      'This mobile number is already in our records. No need to submit again — please speak to the front desk if you need help.',
    submitAnother: 'Submit another inquiry',
    rateLimited: 'Too many requests from this device. Please try again in a few minutes.',
    privacyNote: 'We never store your full Aadhaar number. Your data is only used by the gym.',
  },
  fieldErrors: {
    name_required: 'Please enter the full name.',
    name_length: 'Name must be between 2 and 100 characters.',
    mobile_invalid: 'Enter a valid 10-digit Indian mobile number.',
    dob_required: 'Please select date of birth.',
    dob_invalid: 'Enter a valid date of birth.',
    dob_future: 'Date of birth cannot be in the future.',
    dob_too_old: 'Please enter a valid date of birth (after 1900).',
    address_required: 'Please enter the address.',
    address_length: 'Address must be between 5 and 300 characters.',
    language_invalid: 'Please select Hindi or English.',
    aadhaar_invalid: 'Enter only the last 4 digits (never the full 12-digit number).',
    aadhaar_consent_required: 'Tick the consent box to provide Aadhaar last 4 digits.',
    consent_required: 'Please tick the consent box to continue.',
    person_invalid: 'Invalid person selected.',
    plan_invalid: 'Please select a valid plan.',
    start_date_invalid: 'Please enter a valid start date.',
    total_fee_invalid: 'Enter a valid fee amount.',
    first_payment_invalid: 'Enter a valid payment amount.',
    first_payment_too_high: 'First payment cannot exceed the total fee.',
    mode_invalid: 'Select cash, UPI, or card.',
    membership_invalid: 'Select a valid membership.',
    amount_invalid: 'Amount must be greater than zero.',
    paid_on_invalid: 'Enter a valid payment date.',
    paid_on_future: 'Payment date cannot be in the future.',
    months_invalid: 'Enter a whole number of months (1–120).',
    fee_invalid: 'Enter a valid fee amount (0 or more).',
  },
  statuses: {
    inquiry: 'Inquiry',
    trial: 'Trial',
    member: 'Member',
    expired: 'Expired',
  },
  paymentModes: {
    cash: 'Cash',
    upi: 'UPI',
    card: 'Card',
  },
  messageKinds: {
    welcome: 'Welcome',
    trial_followup: 'Trial Follow-up',
    expiry_5: 'Expiry (5 days)',
    expiry_2: 'Expiry (2 days)',
    expiry_1: 'Expiry (1 day)',
    due_reminder: 'Due Reminder',
  },
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your gym as of today (IST).',
    todayLabel: 'Today (IST)',
    newInquiries: 'New Inquiries',
    activeTrials: 'Active Trials',
    activeMembers: 'Active Members',
    expiringSoon: 'Expiring in 7 Days',
    totalDues: 'Total Dues',
    remindersTitle: 'WhatsApp Reminders',
    remindersDesc:
      'Daily reminders run automatically at 9:00 AM IST. Use dry run to preview what would be sent today without messaging anyone or writing to message_log.',
    runDryRun: 'Run reminders now (dry run)',
    running: 'Running...',
    dryRunResult: 'Dry run complete: {n} message(s) would be sent today ({date}).',
    dryRunEmpty: 'No reminders are due today ({date}).',
    quickActions: 'Quick Actions',
    viewInquiries: 'Manage Inquiries',
    viewExpiring: 'View Expiring',
    viewDues: 'View Dues',
    managePlans: 'Manage Plans',
    tableKind: 'Kind',
    tableMember: 'Member',
    tableTemplate: 'Template',
    tableStatus: 'Status',
  },
  inquiriesPage: {
    title: 'Inquiries & Trials',
    subtitle: 'Follow up with new leads, start a 2-day trial, or convert them into members.',
    searchPlaceholder: 'Search by name, code, or mobile...',
    addInquiry: 'Add Inquiry',
    addInquiryTitle: 'Add Inquiry Manually',
    empty: 'No pending inquiries or trials found.',
    startTrial: 'Start 2-day trial',
    startingTrial: 'Starting...',
    trialStarted: '2-day trial started.',
    makeMember: 'Make member',
    colCode: 'Code',
    colName: 'Name',
    colMobile: 'Mobile',
    colStatus: 'Status',
    colTrial: 'Trial Dates',
    colLang: 'Lang',
    colCreated: 'Added',
    inquiryCreated: 'Inquiry added successfully.',
    duplicateAdmin: 'A person with this mobile number already exists.',
    aadhaarShort: 'Aadhaar',
  },
  makeMemberDialog: {
    title: 'Make Member',
    renewTitle: 'Renew Membership',
    subtitle: 'Select a plan and record the initial payment in one atomic step.',
    planLabel: 'Plan',
    noPlans: 'Please create a plan first on the Plans page.',
    startDateLabel: 'Start Date',
    endDatePreview: 'End Date',
    totalFeeLabel: 'Total Fee (₹)',
    firstPaymentLabel: 'First Payment (₹)',
    modeLabel: 'Payment Mode',
    duePreview: 'Remaining Due',
    submit: 'Confirm & Make Member',
    renewSubmit: 'Confirm Renewal',
    submitting: 'Saving...',
    success: 'Membership created successfully.',
  },
  membersPage: {
    title: 'Members',
    subtitle: 'Active and past members with fee balances and expiry tracking.',
    searchPlaceholder: 'Search by name, code, plan, or mobile...',
    filterAll: 'All',
    filterExpiring: 'Expiring soon (7d)',
    filterDues: 'Has dues',
    filterExpired: 'Expired',
    exportCsv: 'Export CSV',
    empty: 'No members match this filter.',
    colCode: 'Code',
    colName: 'Name',
    colMobile: 'Mobile',
    colPlan: 'Plan',
    colDates: 'Start / End',
    colFee: 'Fee',
    colPaid: 'Paid',
    colDue: 'Due',
    colDaysLeft: 'Days Left',
  },
  memberDetail: {
    backToMembers: 'Back to Members',
    personalDetails: 'Personal Details',
    memberCode: 'Member Code',
    mobile: 'Mobile',
    dob: 'Date of Birth',
    address: 'Address',
    language: 'Preferred Language',
    aadhaarLast4: 'Aadhaar (Last 4)',
    consent: 'Data Consent',
    status: 'Status',
    renewButton: 'Renew Membership',
    membershipHistory: 'Membership History',
    noMemberships: 'No memberships yet.',
    paymentHistory: 'Payment History',
    noPayments: 'No payments recorded yet.',
    addPaymentTitle: 'Add Payment',
    selectMembership: 'Membership',
    amountLabel: 'Amount (₹)',
    paidOnLabel: 'Paid On',
    modeLabel: 'Mode',
    addPaymentSubmit: 'Record Payment',
    addingPayment: 'Recording...',
    paymentAdded: 'Payment recorded.',
    messageLog: 'WhatsApp Message Log',
    noMessages: 'No messages logged yet.',
    colMembership: 'Membership',
    colKind: 'Kind',
    colSentAt: 'Sent At (IST)',
    colStatus: 'Status',
    msgSent: 'Sent',
    msgFailed: 'Failed',
  },
  plansPage: {
    title: 'Plans',
    subtitle: 'Add or edit membership plans and fees.',
    addPlan: 'Add Plan',
    editPlan: 'Edit Plan',
    nameLabel: 'Plan Name',
    namePlaceholder: 'e.g. Monthly, Quarterly, Annual',
    monthsLabel: 'Duration (Months)',
    feeLabel: 'Fee (₹)',
    empty: 'No plans yet. Add your first plan.',
    duplicateName: 'A plan with this name already exists.',
    planSaved: 'Plan saved.',
  },
};

const hi: Messages = {
  appTagline: 'आसान जिम प्रबंधन',
  langSwitchTo: 'English',
  common: {
    loading: 'लोड हो रहा है...',
    save: 'सहेजें',
    saving: 'सहेजा जा रहा है...',
    cancel: 'रद्द करें',
    close: 'बंद करें',
    search: 'खोजें',
    actions: 'कार्रवाई',
    all: 'सभी',
    yes: 'हाँ',
    no: 'नहीं',
    none: '—',
    back: 'वापस',
    edit: 'बदलें',
    add: 'जोड़ें',
    errorGeneric: 'कुछ गलत हो गया। कृपया फिर से प्रयास करें।',
    saved: 'सहेज दिया गया।',
    daysLeft: '{n} दिन बाकी',
    expiredAgo: '{n} दिन पहले समाप्त',
    endsToday: 'आज समाप्त',
    trialEndsToday: 'ट्रायल आज समाप्त',
    trialEnded: 'ट्रायल समाप्त ({n} दिन पहले)',
    monthSingular: 'महीना',
    monthPlural: 'महीने',
    required: 'जरूरी',
    optional: 'वैकल्पिक',
    viewDetails: 'विवरण',
  },
  home: {
    title: '{gym} में आपका स्वागत है',
    subtitle: 'पूछताछ, ट्रायल, मेंबरशिप, फीस और व्हाट्सएप रिमाइंडर एक ही जगह प्रबंधित करें।',
    inquiryCardTitle: 'नई सदस्यता पूछताछ',
    inquiryCardDesc: 'जिम विजिट या फ्री ट्रायल के लिए यह छोटा फॉर्म भरें।',
    inquiryCta: 'पूछताछ फॉर्म खोलें',
    adminCardTitle: 'एडमिन पैनल',
    adminCardDesc: 'पूछताछ, सदस्य, भुगतान, प्लान और रिमाइंडर देखने के लिए लॉगिन करें।',
    adminCta: 'एडमिन लॉगिन',
  },
  nav: {
    dashboard: 'डैशबोर्ड',
    inquiries: 'पूछताछ और ट्रायल',
    members: 'सदस्य',
    plans: 'प्लान',
    publicForm: 'पब्लिक फॉर्म',
    logout: 'लॉगआउट',
  },
  login: {
    title: 'एडमिन लॉगिन',
    subtitle: '{gym} को प्रबंधित करने के लिए साइन इन करें।',
    email: 'ईमेल',
    password: 'पासवर्ड',
    submit: 'साइन इन करें',
    submitting: 'साइन इन हो रहा है...',
    invalid: 'ईमेल या पासवर्ड गलत है।',
    rateLimited: 'बहुत अधिक प्रयास हुए हैं। कृपया कुछ मिनट बाद फिर कोशिश करें।',
    backHome: 'होम पर वापस जाएँ',
  },
  inquiry: {
    title: '{gym} से जुड़ें',
    subtitle: 'अपनी जानकारी दें, हमारी टीम जल्द आपसे संपर्क करेगी।',
    nameLabel: 'पूरा नाम',
    namePlaceholder: 'जैसे: अमित शर्मा',
    mobileLabel: 'मोबाइल नंबर',
    mobilePlaceholder: '98765 43210',
    mobileHint: '10 अंकों का भारतीय व्हाट्सएप नंबर',
    dobLabel: 'जन्म तिथि',
    addressLabel: 'पता',
    addressPlaceholder: 'मकान/फ्लैट, गली, इलाका, शहर',
    languageLabel: 'संदेश के लिए पसंदीदा भाषा',
    languageHi: 'हिन्दी',
    languageEn: 'English',
    aadhaarLabel: 'आधार के अंतिम 4 अंक (वैकल्पिक)',
    aadhaarPlaceholder: 'जैसे: 1234',
    aadhaarHint: 'कृपया पूरा 12 अंकों का आधार नंबर न लिखें। केवल अंतिम 4 अंक ही दें।',
    consentText:
      'मैं सहमति देता/देती हूँ कि जिम मेरी पूछताछ और सदस्यता के प्रबंधन व व्हाट्सएप रिमाइंडर भेजने के लिए मेरा नाम, मोबाइल नंबर, जन्म तिथि, पता, पसंदीदा भाषा और (वैकल्पिक) आधार के अंतिम 4 अंक सहेज सकता है।',
    submit: 'पूछताछ भेजें',
    submitting: 'भेजा जा रहा है...',
    thankYouTitle: 'धन्यवाद!',
    thankYouBody: 'आपकी पूछताछ दर्ज हो गई है। हमारी टीम जल्द व्हाट्सएप पर संपर्क करेगी।',
    thankYouCode: 'संदर्भ कोड',
    duplicateTitle: 'आप पहले से पंजीकृत हैं!',
    duplicateBody:
      'यह मोबाइल नंबर हमारे रिकॉर्ड में पहले से मौजूद है। दोबारा फॉर्म भरने की जरूरत नहीं है। मदद के लिए कृपया रिसेप्शन पर बात करें।',
    submitAnother: 'दूसरी पूछताछ भरें',
    rateLimited: 'बहुत अधिक अनुरोध भेजे गए हैं। कृपया कुछ मिनट बाद प्रयास करें।',
    privacyNote: 'हम आपका पूरा आधार नंबर कभी सहेजते नहीं हैं। आपकी जानकारी केवल जिम द्वारा उपयोग की जाती है।',
  },
  fieldErrors: {
    name_required: 'कृपया पूरा नाम लिखें।',
    name_length: 'नाम 2 से 100 अक्षरों के बीच होना चाहिए।',
    mobile_invalid: 'सही 10 अंकों का भारतीय मोबाइल नंबर डालें।',
    dob_required: 'कृपया जन्म तिथि चुनें।',
    dob_invalid: 'सही जन्म तिथि डालें।',
    dob_future: 'जन्म तिथि भविष्य की नहीं हो सकती।',
    dob_too_old: 'कृपया 1900 के बाद की जन्म तिथि डालें।',
    address_required: 'कृपया पता लिखें।',
    address_length: 'पता 5 से 300 अक्षरों के बीच होना चाहिए।',
    language_invalid: 'कृपया हिन्दी या English चुनें।',
    aadhaar_invalid: 'केवल अंतिम 4 अंक लिखें (पूरा 12 अंकों का नंबर नहीं)।',
    aadhaar_consent_required: 'आधार के अंतिम 4 अंक देने के लिए सहमति बॉक्स पर टिक करें।',
    consent_required: 'आगे बढ़ने के लिए कृपया सहमति बॉक्स पर टिक करें।',
    person_invalid: 'अमान्य व्यक्ति चुना गया।',
    plan_invalid: 'कृपया सही प्लान चुनें।',
    start_date_invalid: 'कृपया सही शुरू होने की तारीख डालें।',
    total_fee_invalid: 'सही फीस राशि डालें।',
    first_payment_invalid: 'सही भुगतान राशि डालें।',
    first_payment_too_high: 'पहला भुगतान कुल फीस से अधिक नहीं हो सकता।',
    mode_invalid: 'नकद, UPI या कार्ड चुनें।',
    membership_invalid: 'सही मेंबरशिप चुनें।',
    amount_invalid: 'राशि शून्य से अधिक होनी चाहिए।',
    paid_on_invalid: 'सही भुगतान तिथि डालें।',
    paid_on_future: 'भुगतान तिथि भविष्य की नहीं हो सकती।',
    months_invalid: 'महीनों की संख्या 1 से 120 के बीच होनी चाहिए।',
    fee_invalid: 'सही फीस राशि डालें (0 या अधिक)।',
  },
  statuses: {
    inquiry: 'पूछताछ',
    trial: 'ट्रायल',
    member: 'सदस्य',
    expired: 'समाप्त',
  },
  paymentModes: {
    cash: 'नकद',
    upi: 'UPI',
    card: 'कार्ड',
  },
  messageKinds: {
    welcome: 'स्वागत',
    trial_followup: 'ट्रायल फॉलो-अप',
    expiry_5: 'समाप्ति (5 दिन)',
    expiry_2: 'समाप्ति (2 दिन)',
    expiry_1: 'समाप्ति (1 दिन)',
    due_reminder: 'बकाया रिमाइंडर',
  },
  dashboard: {
    title: 'डैशबोर्ड',
    subtitle: 'आज (IST) तक आपके जिम का सारांश।',
    todayLabel: 'आज (IST)',
    newInquiries: 'नई पूछताछ',
    activeTrials: 'सक्रिय ट्रायल',
    activeMembers: 'सक्रिय सदस्य',
    expiringSoon: 'अगले 7 दिन में समाप्त',
    totalDues: 'कुल बकाया',
    remindersTitle: 'व्हाट्सएप रिमाइंडर',
    remindersDesc:
      'दैनिक रिमाइंडर रोज सुबह 9:00 बजे IST पर चलते हैं। किसी को मैसेज भेजे बिना या message_log में लिखे बिना जाँचने के लिए ड्राई रन चलाएँ।',
    runDryRun: 'रिमाइंडर अभी चलाएँ (ड्राई रन)',
    running: 'चल रहा है...',
    dryRunResult: 'ड्राई रन पूरा हुआ: आज ({date}) {n} संदेश भेजे जाते।',
    dryRunEmpty: 'आज ({date}) कोई रिमाइंडर बाकी नहीं है।',
    quickActions: 'त्वरित लिंक',
    viewInquiries: 'पूछताछ देखें',
    viewExpiring: 'समाप्त होने वाले',
    viewDues: 'बकाया देखें',
    managePlans: 'प्लान बदलें',
    tableKind: 'प्रकार',
    tableMember: 'सदस्य',
    tableTemplate: 'टेम्पलेट',
    tableStatus: 'स्थिति',
  },
  inquiriesPage: {
    title: 'पूछताछ और ट्रायल',
    subtitle: 'नई पूछताछ से संपर्क करें, 2 दिन का ट्रायल शुरू करें या सदस्य बनाएँ।',
    searchPlaceholder: 'नाम, कोड या मोबाइल से खोजें...',
    addInquiry: 'पूछताछ जोड़ें',
    addInquiryTitle: 'नई पूछताछ हाथ से जोड़ें',
    empty: 'कोई लंबित पूछताछ या ट्रायल नहीं मिला।',
    startTrial: '2 दिन का ट्रायल शुरू करें',
    startingTrial: 'शुरू हो रहा है...',
    trialStarted: '2 दिन का ट्रायल शुरू हो गया।',
    makeMember: 'सदस्य बनाएँ',
    colCode: 'कोड',
    colName: 'नाम',
    colMobile: 'मोबाइल',
    colStatus: 'स्थिति',
    colTrial: 'ट्रायल तारीख',
    colLang: 'भाषा',
    colCreated: 'जुड़ा',
    inquiryCreated: 'पूछताछ जोड़ दी गई।',
    duplicateAdmin: 'इस मोबाइल नंबर से व्यक्ति पहले से मौजूद है।',
    aadhaarShort: 'आधार',
  },
  makeMemberDialog: {
    title: 'सदस्य बनाएँ',
    renewTitle: 'मेंबरशिप रिन्यू करें',
    subtitle: 'प्लान चुनें और पहला भुगतान एक ही चरण में दर्ज करें।',
    planLabel: 'प्लान',
    noPlans: 'कृपया पहले प्लान पेज पर एक प्लान बनाएँ।',
    startDateLabel: 'शुरू होने की तारीख',
    endDatePreview: 'समाप्ति तारीख',
    totalFeeLabel: 'कुल फीस (₹)',
    firstPaymentLabel: 'पहला भुगतान (₹)',
    modeLabel: 'भुगतान का तरीका',
    duePreview: 'शेष बकाया',
    submit: 'पक्का करें और सदस्य बनाएँ',
    renewSubmit: 'रिन्यू पक्का करें',
    submitting: 'सहेजा जा रहा है...',
    success: 'मेंबरशिप बन गई।',
  },
  membersPage: {
    title: 'सदस्य',
    subtitle: 'सक्रिय और पुराने सदस्य, भुगतान, बकाया और समाप्ति स्थिति।',
    searchPlaceholder: 'नाम, कोड, प्लान या मोबाइल से खोजें...',
    filterAll: 'सभी',
    filterExpiring: 'जल्द समाप्त (7 दिन)',
    filterDues: 'बकाया है',
    filterExpired: 'समाप्त',
    exportCsv: 'CSV डाउनलोड',
    empty: 'इस फ़िल्टर के अनुसार कोई सदस्य नहीं मिला।',
    colCode: 'कोड',
    colName: 'नाम',
    colMobile: 'मोबाइल',
    colPlan: 'प्लान',
    colDates: 'शुरू / समाप्त',
    colFee: 'फीस',
    colPaid: 'जमा',
    colDue: 'बकाया',
    colDaysLeft: 'बाकी दिन',
  },
  memberDetail: {
    backToMembers: 'सदस्यों पर वापस जाएँ',
    personalDetails: 'व्यक्तिगत जानकारी',
    memberCode: 'सदस्य कोड',
    mobile: 'मोबाइल',
    dob: 'जन्म तिथि',
    address: 'पता',
    language: 'पसंदीदा भाषा',
    aadhaarLast4: 'आधार (अंतिम 4)',
    consent: 'डेटा सहमति',
    status: 'स्थिति',
    renewButton: 'मेंबरशिप रिन्यू करें',
    membershipHistory: 'मेंबरशिप इतिहास',
    noMemberships: 'अभी कोई मेंबरशिप नहीं है।',
    paymentHistory: 'भुगतान इतिहास',
    noPayments: 'अभी कोई भुगतान दर्ज नहीं है।',
    addPaymentTitle: 'भुगतान जोड़ें',
    selectMembership: 'मेंबरशिप',
    amountLabel: 'राशि (₹)',
    paidOnLabel: 'भुगतान तिथि',
    modeLabel: 'तरीका',
    addPaymentSubmit: 'भुगतान दर्ज करें',
    addingPayment: 'दर्ज हो रहा है...',
    paymentAdded: 'भुगतान दर्ज हो गया।',
    messageLog: 'व्हाट्सएप संदेश लॉग',
    noMessages: 'अभी कोई संदेश लॉग नहीं है।',
    colMembership: 'मेंबरशिप',
    colKind: 'प्रकार',
    colSentAt: 'समय (IST)',
    colStatus: 'स्थिति',
    msgSent: 'भेजा गया',
    msgFailed: 'विफल',
  },
  plansPage: {
    title: 'प्लान',
    subtitle: 'मेंबरशिप प्लान और फीस जोड़ें या बदलें।',
    addPlan: 'प्लान जोड़ें',
    editPlan: 'प्लान बदलें',
    nameLabel: 'प्लान का नाम',
    namePlaceholder: 'जैसे: मासिक, तिमाही, वार्षिक',
    monthsLabel: 'अवधि (महीने)',
    feeLabel: 'फीस (₹)',
    empty: 'अभी कोई प्लान नहीं है। पहला प्लान जोड़ें।',
    duplicateName: 'इस नाम का प्लान पहले से मौजूद है।',
    planSaved: 'प्लान सहेज दिया गया।',
  },
};

export function getMessages(lang: Lang): Messages {
  return lang === 'hi' ? hi : en;
}

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}
