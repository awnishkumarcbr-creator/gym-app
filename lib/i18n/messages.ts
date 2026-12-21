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
    confirm: string;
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
    overdueDays: string;
    endsToday: string;
    trialEndsToday: string;
    trialEnded: string;
    monthSingular: string;
    monthPlural: string;
    required: string;
    optional: string;
    viewDetails: string;
    verified: string;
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
    dues: string;
    collections: string;
    whatsapp: string;
    plans: string;
    settings: string;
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
    sectionPersonal: string;
    sectionContact: string;
    sectionConsent: string;
    sectionVerify: string;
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
    duplicateInactiveTitle: string;
    duplicateInactiveBody: string;
    submitAnother: string;
    rateLimited: string;
    privacyNote: string;
    sendOtp: string;
    sendingOtp: string;
    otpHint: string;
    otpLabel: string;
    otpPlaceholder: string;
    verifyAndSubmit: string;
    verifyingOtp: string;
    resendOtp: string;
    resendIn: string;
    editDetails: string;
    otpSent: string;
    otpRequired: string;
    otpWrong: string;
    otpExpired: string;
    otpAttemptsExceeded: string;
    otpCooldown: string;
    otpHourlyLimit: string;
    otpSendFailed: string;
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
    overdue: string;
    totalDues: string;
    overdueSectionTitle: string;
    overdueSectionSubtitle: string;
    overdueEmpty: string;
    remindersTitle: string;
    remindersDesc: string;
    remindersModeManual: string;
    remindersModeApi: string;
    runDryRun: string;
    running: string;
    dryRunResult: string;
    dryRunEmpty: string;
    openWhatsAppList: string;
    quickActions: string;
    viewInquiries: string;
    viewExpiring: string;
    viewOverdue: string;
    viewDues: string;
    managePlans: string;
    tableKind: string;
    tableMember: string;
    tableTemplate: string;
    tableStatus: string;
    colDaysOverdue: string;
    colLastPlan: string;
    colDue: string;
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
    duplicateInactiveAdmin: string;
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
  deactivateDialog: {
    title: string;
    subtitle: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    confirm: string;
    submitting: string;
    success: string;
    reactivateSuccess: string;
  };
  membersPage: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    filterExpiring: string;
    filterOverdue: string;
    filterOverdue30: string;
    filterDues: string;
    filterExpired: string;
    filterInactive: string;
    exportCsv: string;
    empty: string;
    inactiveEmpty: string;
    deactivate: string;
    reactivate: string;
    renew: string;
    colCode: string;
    colName: string;
    colMobile: string;
    colPlan: string;
    colDates: string;
    colFee: string;
    colPaid: string;
    colDue: string;
    colDaysLeft: string;
    colDeactivated: string;
    colReason: string;
    badgeExpiring: string;
    badgeHasDues: string;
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
    deactivatedAt: string;
    deactivationReason: string;
    renewButton: string;
    deactivateButton: string;
    reactivateButton: string;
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
    msgManualOpened: string;
  };
  whatsappPage: {
    title: string;
    subtitle: string;
    notice: string;
    sendOnWhatsApp: string;
    openedToday: string;
    emptySection: string;
    sectionExpiring: string;
    sectionOverdue: string;
    sectionDues: string;
    sectionTrials: string;
    previewLabel: string;
    dueLabel: string;
    modeBadgeManual: string;
    modeBadgeApi: string;
    buttonLabel: string;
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
    confirm: 'Confirm',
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
    overdueDays: 'Overdue {n} days',
    endsToday: 'Ends today',
    trialEndsToday: 'Trial ends today',
    trialEnded: 'Trial ended ({n}d ago)',
    monthSingular: 'month',
    monthPlural: 'months',
    required: 'Required',
    optional: 'Optional',
    viewDetails: 'Details',
    verified: 'Verified',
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
    dues: 'Dues',
    collections: 'Collections',
    whatsapp: 'WhatsApp List',
    plans: 'Plans',
    settings: 'Settings',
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
    sectionPersonal: 'Personal Details',
    sectionContact: 'Contact & Preferences',
    sectionConsent: 'Privacy & Consent',
    sectionVerify: 'Verify WhatsApp Number',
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
    duplicateInactiveTitle: 'Welcome back!',
    duplicateInactiveBody:
      'This mobile number belongs to an inactive profile in our records. Please ask the front desk to reactivate or renew your membership instead of creating a new entry.',
    submitAnother: 'Submit another inquiry',
    rateLimited: 'Too many requests from this device. Please try again in a few minutes.',
    privacyNote: 'We never store your full Aadhaar number. Your data is only used by the gym.',
    sendOtp: 'Send OTP on WhatsApp',
    sendingOtp: 'Sending OTP...',
    otpHint: 'We will send a 6-digit verification code to your WhatsApp number.',
    otpLabel: 'Enter 6-digit OTP',
    otpPlaceholder: '000000',
    verifyAndSubmit: 'Verify & Submit Inquiry',
    verifyingOtp: 'Verifying...',
    resendOtp: 'Resend OTP',
    resendIn: 'Resend in {n}s',
    editDetails: 'Edit details',
    otpSent: 'OTP sent to your WhatsApp number.',
    otpRequired: 'Please verify your mobile number with OTP first.',
    otpWrong: 'Incorrect code. {n} attempt(s) left.',
    otpExpired: 'OTP has expired. Please request a new code.',
    otpAttemptsExceeded: 'Too many wrong attempts. Please request a new OTP.',
    otpCooldown: 'Please wait {n}s before requesting another OTP.',
    otpHourlyLimit: 'Maximum 3 OTP requests per hour reached for this number.',
    otpSendFailed: 'Could not send OTP right now. Please try again shortly.',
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
    amount_exceeds_due: 'Amount cannot exceed the remaining due.',
    no_due_remaining: 'No balance due remains on this membership.',
    extension_days_invalid: 'Enter between 1 and 365 days.',
    logo_url_invalid: 'Logo URL must start with http:// or https://.',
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
    inactive: 'Inactive',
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
    overdue: 'Overdue',
    due_reminder: 'Due Reminder',
    payment_received: 'Payment Receipt',
    membership_extended: 'Membership Extended',
  },
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your gym as of today (IST).',
    todayLabel: 'Today (IST)',
    newInquiries: 'New Inquiries',
    activeTrials: 'Active Trials',
    activeMembers: 'Active Members',
    expiringSoon: 'Expiring (7d)',
    overdue: 'Overdue',
    totalDues: 'Total Dues',
    overdueSectionTitle: 'Overdue Members',
    overdueSectionSubtitle: 'Active profiles whose latest membership ended before today.',
    overdueEmpty: 'No overdue members right now. Great job!',
    remindersTitle: 'WhatsApp Reminders',
    remindersDesc:
      'Use Today’s WhatsApp List for instant click-to-chat messages. Automated daily API reminders run at 9:00 AM IST only when WHATSAPP_MODE="api".',
    remindersModeManual: 'Mode: Manual click-to-chat',
    remindersModeApi: 'Mode: WhatsApp Cloud API',
    runDryRun: 'Run API dry run',
    running: 'Running...',
    dryRunResult: 'Dry run complete: {n} message(s) would be sent today ({date}).',
    dryRunEmpty: 'No reminders are due today ({date}).',
    openWhatsAppList: 'Open WhatsApp List',
    quickActions: 'Quick Actions',
    viewInquiries: 'Manage Inquiries',
    viewExpiring: 'View Expiring',
    viewOverdue: 'View Overdue',
    viewDues: 'View Dues',
    managePlans: 'Manage Plans',
    tableKind: 'Kind',
    tableMember: 'Member',
    tableTemplate: 'Template',
    tableStatus: 'Status',
    colDaysOverdue: 'Overdue',
    colLastPlan: 'Last Plan',
    colDue: 'Due',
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
    duplicateInactiveAdmin: '"{name}" already exists as an inactive profile. Reactivate or renew instead of creating a duplicate.',
    aadhaarShort: 'Aadhaar',
  },
  makeMemberDialog: {
    title: 'Make Member',
    renewTitle: 'Renew Membership',
    subtitle: 'Select a plan and record the payment received in one atomic transaction.',
    planLabel: 'Plan',
    noPlans: 'Please create a plan first on the Plans page.',
    startDateLabel: 'Start Date',
    endDatePreview: 'End Date',
    totalFeeLabel: 'Total Fee (₹)',
    firstPaymentLabel: 'Payment Received (₹)',
    modeLabel: 'Payment Mode',
    duePreview: 'Remaining Due',
    submit: 'Confirm & Make Member',
    renewSubmit: 'Confirm Renewal',
    submitting: 'Saving...',
    success: 'Membership saved successfully.',
  },
  deactivateDialog: {
    title: 'Deactivate Member',
    subtitle: 'This keeps all history safe and hides {name} from default lists and reminders. You can reactivate anytime.',
    reasonLabel: 'Reason (Optional)',
    reasonPlaceholder: 'e.g. Relocated, paused training, requested hold',
    confirm: 'Deactivate',
    submitting: 'Deactivating...',
    success: '{name} has been deactivated.',
    reactivateSuccess: '{name} has been reactivated.',
  },
  membersPage: {
    title: 'Members',
    subtitle: 'Track renewals, overdue memberships, fee balances, and inactive profiles.',
    searchPlaceholder: 'Search by name, code, plan, or mobile...',
    filterAll: 'All',
    filterExpiring: 'Expiring soon (7d)',
    filterOverdue: 'Overdue',
    filterOverdue30: 'Overdue 30+ days',
    filterDues: 'Has dues',
    filterExpired: 'Expired',
    filterInactive: 'Inactive',
    exportCsv: 'Export CSV',
    empty: 'No members match this filter.',
    inactiveEmpty: 'No inactive profiles found.',
    deactivate: 'Deactivate',
    reactivate: 'Reactivate',
    renew: 'Renew',
    colCode: 'Code',
    colName: 'Name',
    colMobile: 'Mobile',
    colPlan: 'Plan',
    colDates: 'Start / End',
    colFee: 'Fee',
    colPaid: 'Paid',
    colDue: 'Due',
    colDaysLeft: 'Status / Days',
    colDeactivated: 'Deactivated',
    colReason: 'Reason',
    badgeExpiring: 'Expiring soon',
    badgeHasDues: 'Has dues',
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
    deactivatedAt: 'Deactivated On',
    deactivationReason: 'Reason',
    renewButton: 'Renew Membership',
    deactivateButton: 'Deactivate',
    reactivateButton: 'Reactivate',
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
    colSentAt: 'Time (IST)',
    colStatus: 'Status',
    msgSent: 'Sent (API)',
    msgFailed: 'Failed (API)',
    msgManualOpened: 'Opened (Manual)',
  },
  whatsappPage: {
    title: "Today's WhatsApp List",
    subtitle: 'Send reminders with one tap using WhatsApp click-to-chat in each member’s preferred language.',
    notice: 'Note: "Opened today ✓" only means the WhatsApp chat link was opened from here — not that the message was sent or delivered.',
    sendOnWhatsApp: 'Send on WhatsApp',
    openedToday: 'Opened today',
    emptySection: 'Everyone is all caught up here!',
    sectionExpiring: 'Expiring in 5 Days or Less',
    sectionOverdue: 'Overdue Members',
    sectionDues: 'Members with Dues',
    sectionTrials: 'Trials Ending',
    previewLabel: 'Message preview',
    dueLabel: 'Due',
    modeBadgeManual: 'Manual Mode',
    modeBadgeApi: 'API Mode (manual still available)',
    buttonLabel: 'WhatsApp',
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
    confirm: 'पक्का करें',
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
    overdueDays: '{n} दिन ओवरड्यू',
    endsToday: 'आज समाप्त',
    trialEndsToday: 'ट्रायल आज समाप्त',
    trialEnded: 'ट्रायल समाप्त ({n} दिन पहले)',
    monthSingular: 'महीना',
    monthPlural: 'महीने',
    required: 'जरूरी',
    optional: 'वैकल्पिक',
    viewDetails: 'विवरण',
    verified: 'सत्यापित',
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
    dues: 'बकाया',
    collections: 'कलेक्शन',
    whatsapp: 'व्हाट्सएप लिस्ट',
    plans: 'प्लान',
    settings: 'सेटिंग्स',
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
    sectionPersonal: 'व्यक्तिगत जानकारी',
    sectionContact: 'संपर्क और भाषा',
    sectionConsent: 'गोपनीयता और सहमति',
    sectionVerify: 'व्हाट्सएप नंबर सत्यापित करें',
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
    duplicateInactiveTitle: 'वापसी पर स्वागत है!',
    duplicateInactiveBody:
      'यह मोबाइल नंबर हमारे रिकॉर्ड में एक निष्क्रिय (Inactive) प्रोफ़ाइल से जुड़ा है। नया फॉर्म भरने के बजाय कृपया रिसेप्शन पर इसे फिर से सक्रिय या रिन्यू कराएँ।',
    submitAnother: 'दूसरी पूछताछ भरें',
    rateLimited: 'बहुत अधिक अनुरोध भेजे गए हैं। कृपया कुछ मिनट बाद प्रयास करें।',
    privacyNote: 'हम आपका पूरा आधार नंबर कभी सहेजते नहीं हैं। आपकी जानकारी केवल जिम द्वारा उपयोग की जाती है।',
    sendOtp: 'व्हाट्सएप पर OTP भेजें',
    sendingOtp: 'OTP भेजा जा रहा है...',
    otpHint: 'हम आपके व्हाट्सएप नंबर पर 6 अंकों का कोड भेजेंगे।',
    otpLabel: '6 अंकों का OTP दर्ज करें',
    otpPlaceholder: '000000',
    verifyAndSubmit: 'सत्यापित करें और सबमिट करें',
    verifyingOtp: 'जाँचा जा रहा है...',
    resendOtp: 'OTP दोबारा भेजें',
    resendIn: '{n} सेकंड में दोबारा भेजें',
    editDetails: 'जानकारी बदलें',
    otpSent: 'OTP आपके व्हाट्सएप नंबर पर भेज दिया गया है।',
    otpRequired: 'कृपया पहले OTP से मोबाइल नंबर सत्यापित करें।',
    otpWrong: 'गलत कोड। {n} प्रयास बाकी हैं।',
    otpExpired: 'OTP समाप्त हो गया है। कृपया नया कोड मँगवाएँ।',
    otpAttemptsExceeded: 'बहुत बार गलत कोड डाला गया। कृपया नया OTP मँगवाएँ।',
    otpCooldown: 'कृपया दूसरा OTP मँगवाने से पहले {n} सेकंड प्रतीक्षा करें।',
    otpHourlyLimit: 'इस नंबर के लिए 1 घंटे में अधिकतम 3 OTP की सीमा पूरी हो गई है।',
    otpSendFailed: 'अभी OTP नहीं भेजा जा सका। कृपया थोड़ी देर बाद प्रयास करें।',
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
    amount_exceeds_due: 'राशि शेष बकाया से अधिक नहीं हो सकती।',
    no_due_remaining: 'इस मेंबरशिप पर कोई बकाया नहीं बचा है।',
    extension_days_invalid: '1 से 365 के बीच दिन डालें।',
    logo_url_invalid: 'लोगो URL http:// या https:// से शुरू होना चाहिए।',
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
    inactive: 'निष्क्रिय',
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
    overdue: 'ओवरड्यू',
    due_reminder: 'बकाया रिमाइंडर',
    payment_received: 'भुगतान रसीद',
    membership_extended: 'सदस्यता विस्तार',
  },
  dashboard: {
    title: 'डैशबोर्ड',
    subtitle: 'आज (IST) तक आपके जिम का सारांश।',
    todayLabel: 'आज (IST)',
    newInquiries: 'नई पूछताछ',
    activeTrials: 'सक्रिय ट्रायल',
    activeMembers: 'सक्रिय सदस्य',
    expiringSoon: 'जल्द समाप्त (7 दिन)',
    overdue: 'ओवरड्यू',
    totalDues: 'कुल बकाया',
    overdueSectionTitle: 'ओवरड्यू सदस्य',
    overdueSectionSubtitle: 'जिन सदस्यों की पिछली मेंबरशिप आज से पहले समाप्त हो चुकी है।',
    overdueEmpty: 'अभी कोई ओवरड्यू सदस्य नहीं है!',
    remindersTitle: 'व्हाट्सएप रिमाइंडर',
    remindersDesc:
      'क्लिक-टू-चैट संदेशों के लिए आज की व्हाट्सएप लिस्ट खोलें। ऑटोमेटेड दैनिक API रिमाइंडर केवल WHATSAPP_MODE="api" होने पर चलते हैं।',
    remindersModeManual: 'मोड: मैनुअल क्लिक-टू-चैट',
    remindersModeApi: 'मोड: व्हाट्सएप क्लाउड API',
    runDryRun: 'API ड्राई रन चलाएँ',
    running: 'चल रहा है...',
    dryRunResult: 'ड्राई रन पूरा हुआ: आज ({date}) {n} संदेश भेजे जाते।',
    dryRunEmpty: 'आज ({date}) कोई रिमाइंडर बाकी नहीं है।',
    openWhatsAppList: 'व्हाट्सएप लिस्ट खोलें',
    quickActions: 'त्वरित लिंक',
    viewInquiries: 'पूछताछ देखें',
    viewExpiring: 'समाप्त होने वाले',
    viewOverdue: 'ओवरड्यू देखें',
    viewDues: 'बकाया देखें',
    managePlans: 'प्लान बदलें',
    tableKind: 'प्रकार',
    tableMember: 'सदस्य',
    tableTemplate: 'टेम्पलेट',
    tableStatus: 'स्थिति',
    colDaysOverdue: 'ओवरड्यू',
    colLastPlan: 'पिछला प्लान',
    colDue: 'बकाया',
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
    duplicateInactiveAdmin: '"{name}" पहले से निष्क्रिय (Inactive) रूप में मौजूद है। नया बनाने के बजाय फिर से सक्रिय या रिन्यू करें।',
    aadhaarShort: 'आधार',
  },
  makeMemberDialog: {
    title: 'सदस्य बनाएँ',
    renewTitle: 'मेंबरशिप रिन्यू करें',
    subtitle: 'प्लान चुनें और भुगतान एक ही सुरक्षित लेन-देन में दर्ज करें।',
    planLabel: 'प्लान',
    noPlans: 'कृपया पहले प्लान पेज पर एक प्लान बनाएँ।',
    startDateLabel: 'शुरू होने की तारीख',
    endDatePreview: 'समाप्ति तारीख',
    totalFeeLabel: 'कुल फीस (₹)',
    firstPaymentLabel: 'प्राप्त भुगतान (₹)',
    modeLabel: 'भुगतान का तरीका',
    duePreview: 'शेष बकाया',
    submit: 'पक्का करें और सदस्य बनाएँ',
    renewSubmit: 'रिन्यू पक्का करें',
    submitting: 'सहेजा जा रहा है...',
    success: 'मेंबरशिप सहेजी गई।',
  },
  deactivateDialog: {
    title: 'सदस्य निष्क्रिय करें',
    subtitle: '{name} का सारा इतिहास सुरक्षित रहेगा और उन्हें सामान्य लिस्ट व रिमाइंडर से छुपा दिया जाएगा। आप कभी भी फिर से सक्रिय कर सकते हैं।',
    reasonLabel: 'कारण (वैकल्पिक)',
    reasonPlaceholder: 'जैसे: शहर बदल लिया, अभी ब्रेक पर हैं',
    confirm: 'निष्क्रिय करें',
    submitting: 'किया जा रहा है...',
    success: '{name} को निष्क्रिय कर दिया गया।',
    reactivateSuccess: '{name} को फिर से सक्रिय कर दिया गया।',
  },
  membersPage: {
    title: 'सदस्य',
    subtitle: 'रिन्यूअल, ओवरड्यू, बकाया फीस और निष्क्रिय प्रोफ़ाइल देखें।',
    searchPlaceholder: 'नाम, कोड, प्लान या मोबाइल से खोजें...',
    filterAll: 'सभी',
    filterExpiring: 'जल्द समाप्त (7 दिन)',
    filterOverdue: 'ओवरड्यू',
    filterOverdue30: '30+ दिन ओवरड्यू',
    filterDues: 'बकाया है',
    filterExpired: 'समाप्त',
    filterInactive: 'निष्क्रिय',
    exportCsv: 'CSV डाउनलोड',
    empty: 'इस फ़िल्टर के अनुसार कोई सदस्य नहीं मिला।',
    inactiveEmpty: 'कोई निष्क्रिय प्रोफ़ाइल नहीं मिली।',
    deactivate: 'निष्क्रिय करें',
    reactivate: 'पुनः सक्रिय करें',
    renew: 'रिन्यू',
    colCode: 'कोड',
    colName: 'नाम',
    colMobile: 'मोबाइल',
    colPlan: 'प्लान',
    colDates: 'शुरू / समाप्त',
    colFee: 'फीस',
    colPaid: 'जमा',
    colDue: 'बकाया',
    colDaysLeft: 'स्थिति / दिन',
    colDeactivated: 'निष्क्रिय तिथि',
    colReason: 'कारण',
    badgeExpiring: 'जल्द समाप्त',
    badgeHasDues: 'बकाया है',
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
    deactivatedAt: 'निष्क्रिय तिथि',
    deactivationReason: 'कारण',
    renewButton: 'मेंबरशिप रिन्यू करें',
    deactivateButton: 'निष्क्रिय करें',
    reactivateButton: 'पुनः सक्रिय करें',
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
    msgSent: 'भेजा गया (API)',
    msgFailed: 'विफल (API)',
    msgManualOpened: 'खोला गया (मैनुअल)',
  },
  whatsappPage: {
    title: 'आज की व्हाट्सएप लिस्ट',
    subtitle: 'हर सदस्य की पसंदीदा भाषा में एक क्लिक में व्हाट्सएप रिमाइंडर भेजें।',
    notice: 'ध्यान दें: "आज खोला गया ✓" का मतलब केवल यह है कि व्हाट्सएप चैट यहाँ से खोली गई — यह संदेश भेजे जाने या डिलीवर होने की पुष्टि नहीं है।',
    sendOnWhatsApp: 'व्हाट्सएप पर भेजें',
    openedToday: 'आज खोला गया',
    emptySection: 'यहाँ अभी सब पूरा है!',
    sectionExpiring: '5 दिन या कम में समाप्त',
    sectionOverdue: 'ओवरड्यू सदस्य',
    sectionDues: 'बकाया वाले सदस्य',
    sectionTrials: 'समाप्त हो रहे ट्रायल',
    previewLabel: 'संदेश प्रीव्यू',
    dueLabel: 'बकाया',
    modeBadgeManual: 'मैनुअल मोड',
    modeBadgeApi: 'API मोड (मैनुअल भी उपलब्ध)',
    buttonLabel: 'व्हाट्सएप',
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
