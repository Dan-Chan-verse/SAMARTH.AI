/**
 * Samarth AI - Internationalization (i18n) Scaffold
 * Supports English and Hindi with RTL-ready structure
 */

// ---- Translation Dictionary ----
const translations = {
  en: {
    // ---- General ----
    appName: 'Samarth AI',
    tagline: 'Early distress detection. Confidential support.',
    loading: 'Loading...',
    error: 'Something went wrong',
    retry: 'Try again',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    view: 'View',
    close: 'Close',
    back: 'Back',
    next: 'Next',
    submit: 'Submit',
    confirm: 'Confirm',
    yes: 'Yes',
    no: 'No',
    ok: 'OK',
    done: 'Done',
    search: 'Search',
    filter: 'Filter',
    sort: 'Sort',
    export: 'Export',
    import: 'Import',
    download: 'Download',
    upload: 'Upload',
    refresh: 'Refresh',
    sync: 'Sync',
    settings: 'Settings',
    profile: 'Profile',
    logout: 'Sign out',
    login: 'Sign in',
    register: 'Register',

    // ---- Navigation ----
    navDashboard: 'Dashboard',
    navVitals: 'Daily Vitals',
    navDistress: 'Distress Indicator',
    navAssessments: 'Assessments',
    navMedical: 'Medical Records',
    navConsults: 'Specialist Consults',
    navToolkit: 'Resilience Toolkit',
    navPrivacy: 'Privacy Centre',
    navHistory: 'History',
    navCounsellor: 'Counsellor Console',
    navUnit: 'Unit Dashboard',

    // ---- Landing Page ----
    heroTitle: 'Soldiers and police suffer in silence.',
    heroSubtitle: 'Samarth AI uses wearables to spot distress early and offers confidential support.',
    heroCta: 'Request a Pilot',
    heroDisclaimer: 'Not a diagnostic tool. Not surveillance. Opt-in only.',

    problemTitle: 'The Problem',
    problemDesc: 'Uniformed personnel face unique stressors — operational tempo, separation, trauma — but stigma and career concerns prevent help-seeking. Early signs go unnoticed until crisis.',

    howItWorksTitle: 'How It Works',
    step1Title: 'Continuous Monitoring',
    step1Desc: 'Wearable vitals (HR, HRV, SpO₂, sleep, steps, skin temp) + clinical data + validated psychological assessments.',
    step2Title: 'Early Insight',
    step2Desc: 'Transparent demo model combines physiological trends and self-reports into a gentle band: Steady / Watch / Needs support.',
    step3Title: 'Confidential Support',
    step3Desc: 'Opt-in routing to counsellors, Tele-MANAS 14416, or specialists. Command never sees individual data.',

    trustTitle: 'Trust & Privacy',
    trustPoints: [
      'Opt-in consent for every data source',
      'Command never sees individual data',
      'DPDP Act 2023 aligned — export & delete anytime',
      'Human in the loop for every escalation',
      'All data simulated in this demo'
    ],

    audienceTitle: 'Built For',
    audiencePersonnel: 'Personnel',
    audiencePersonnelDesc: 'Daily vitals, assessments, toolkit, crisis button — all confidential.',
    audienceFamilies: 'Families',
    audienceFamiliesDesc: 'Psychoeducation, referral guidance, crisis resources.',
    audienceCommanders: 'Commanders',
    audienceCommandersDesc: 'Anonymised unit aggregates only. Minimum cohort 10. No names.',
    audienceClinicians: 'Clinicians',
    audienceCliniciansDesc: 'Referred cases with trends, triage list, private notes.',

    faqTitle: 'Frequently Asked Questions',
    faq1Q: 'Is this a medical diagnostic tool?',
    faq1A: 'No. Samarth AI is an early distress indicator only. It does not diagnose any condition. "Not a diagnosis" is shown permanently.',
    faq2Q: 'Who can see my data?',
    faq2A: 'Only you and your opted-in counsellor. Command/unit leadership never sees individual data. Aggregates require minimum 10 personnel.',
    faq3Q: 'What happens if I\'m flagged "Needs support"?',
    faq3A: 'You see confidential options: Tele-MANAS 14416, your unit counsellor, or book a specialist. No automatic escalation.',
    faq4Q: 'Is my wearable data stored?',
    faq4A: 'Only with your consent. You control per-source toggles in Privacy Centre. Export or delete anytime.',
    faq5Q: 'What assessments are used?',
    faq5A: 'PSS-10 (perceived stress), GAD-7 (anxiety), PHQ-9 (depression), and a COPSOQ-inspired workplace conditions demo survey.',

    pilotTitle: 'Request a Pilot',
    pilotDesc: 'Deploy Samarth AI in your unit. Front-end demo only — backend integration available on request.',
    pilotName: 'Full Name',
    pilotEmail: 'Official Email',
    pilotUnit: 'Unit / Formation',
    pilotRole: 'Role',
    pilotMessage: 'Requirements',
    pilotSubmit: 'Submit Request',
    pilotSuccess: 'Request submitted. We\'ll contact you within 48 hours.',

    footerDisclaimer: 'Samarth AI is a confidential early-distress detection platform for uniformed personnel. NOT a diagnostic tool. NOT surveillance. All data in this demo is SIMULATED. Tele-MANAS 14416 verified. Emergency: 112.',

    // ---- Personnel App ----
    appWelcome: 'Welcome back',
    appSyncing: 'Syncing wearables...',
    appLastSync: 'Last sync',
    appSimulatedData: 'All data is simulated',

    // Vitals
    vitalsTitle: 'Daily Vitals',
    vitals24h: '24 Hours',
    vitals7d: '7 Days',
    vitals30d: '30 Days',
    vitalsHeartRate: 'Heart Rate',
    vitalsHRV: 'HRV (RMSSD)',
    vitalsSpO2: 'SpO₂',
    vitalsSleep: 'Sleep',
    vitalsSteps: 'Steps',
    vitalsSkinTemp: 'Skin Temp',
    vitalsSyncHistory: 'Sync History',
    vitalsSource: 'Source',
    vitalsWearable: 'Wearable',
    vitalsHealthConnect: 'Health Connect',
    vitalsManual: 'Manual Entry',
    vitalsSynced: 'Synced',
    vitalsPending: 'Pending',
    vitalsFailed: 'Failed',
    vitalsNoData: 'No vitals data yet. Sync your wearable.',

    // Distress Indicator
    distressTitle: 'Early Distress Indicator',
    distressSteady: 'Steady',
    distressWatch: 'Watch',
    distressSupport: 'Needs support',
    distressConfidence: 'Confidence',
    distressDrivers: 'Top drivers',
    distressWeeklyChange: 'What changed since last week',
    distressDisclaimer: 'Not a diagnosis.',
    distressBandSteadyDesc: 'Physiological trends and assessments within normal range.',
    distressBandWatchDesc: 'Some indicators suggest increased stress. Consider using the toolkit or speaking with a counsellor.',
    distressBandSupportDesc: 'Multiple indicators elevated. Confidential support options are available below.',

    // Assessments
    assessmentsTitle: 'Psychological Assessments',
    assessmentsGAD7: 'GAD-7 (Anxiety)',
    assessmentsPHQ9: 'PHQ-9 (Depression)',
    assessmentsPSS10: 'PSS-10 (Perceived Stress)',
    assessmentsCOPSOQ: 'COPSOQ (Work Stress)',
    assessmentsTake: 'Take Assessment',
    assessmentsRetake: 'Retake',
    assessmentsHistory: 'History',
    assessmentsScore: 'Score',
    assessmentsSeverity: 'Severity',
    assessmentsDate: 'Date',
    assessmentsMinimal: 'Minimal',
    assessmentsMild: 'Mild',
    assessmentsModerate: 'Moderate',
    assessmentsSevere: 'Severe',
    assessmentsProvisional: 'Provisional',
    assessmentsHigh: 'High',
    assessmentsLowStress: 'Low stress',
    assessmentsModerateStress: 'Moderate stress',
    assessmentsHighStress: 'High stress',
    assessmentsQuestion: 'Question',
    assessmentsOption0: 'Not at all',
    assessmentsOption1: 'Several days',
    assessmentsOption2: 'More than half the days',
    assessmentsOption3: 'Nearly every day',
    assessmentsSubmit: 'Submit Assessment',
    assessmentsDisclaimer: 'These are screening tools, not diagnoses. Discuss results with a healthcare professional.',
    assessmentsTODO: 'TODO: Verify item wording against official license',

    // Crisis Screen (PHQ-9 Item 9)
    crisisTitle: 'You matter. Help is here now.',
    crisisSubtitle: 'Your response indicates you may be having difficult thoughts. You don\'t have to face this alone.',
    crisisTelemanas: 'Tele-MANAS',
    crisisTelemanasDesc: 'National mental health helpline — 24/7, confidential',
    crisisEmergency: 'Emergency',
    crisisEmergencyDesc: 'Immediate danger — police, fire, ambulance',
    crisisCounsellor: 'Unit Counsellor',
    crisisCounsellorDesc: 'Your assigned confidential counsellor',
    crisisChat: 'Chat with a counsellor',
    crisisBack: 'I\'m safe, go back',

    // Medical Records
    medicalTitle: 'Medical Records',
    medicalAnnual: 'Annual Medical Evaluation',
    medicalBlood: 'Blood Work',
    medicalLipid: 'Lipid Profile',
    medicalUpload: 'Upload Record',
    medicalView: 'View Details',
    medicalParameter: 'Parameter',
    medicalValue: 'Value',
    medicalUnit: 'Unit',
    medicalRefRange: 'Reference Range',
    medicalStatus: 'Status',
    medicalNormal: 'Normal',
    medicalHigh: 'High',
    medicalLow: 'Low',
    medicalNoRecords: 'No medical records uploaded yet.',

    // Specialist Consults
    consultsTitle: 'Specialist Consults',
    consultsBook: 'Book Consultation',
    consultsUpcoming: 'Upcoming',
    consultsPast: 'Past',
    consultsDoctor: 'Doctor',
    consultsSpeciality: 'Speciality',
    consultsMode: 'Mode',
    consultsDate: 'Date',
    consultsTime: 'Time',
    consultsAnonymous: 'Anonymous',
    consultsVideo: 'Video',
    consultsAudio: 'Audio',
    consultsInPerson: 'In-person',
    consultsSample: 'Sample doctor',
    consultsSelectDoctor: 'Select Doctor',
    consultsSelectDate: 'Select Date',
    consultsSelectTime: 'Select Time',
    consultsConfirm: 'Confirm Booking',
    consultsBooked: 'Booked',
    consultsCompleted: 'Completed',
    consultsCancelled: 'Cancelled',
    consultsNoBookings: 'No consultations booked yet.',

    // Resilience Toolkit
    toolkitTitle: 'Resilience Toolkit',
    toolkitBreathing: 'Guided Breathing',
    toolkitSoundscapes: 'Soundscapes',
    toolkitJournal: 'Private Journal',
    toolkitBreathingInhale: 'Inhale',
    toolkitBreathingHold: 'Hold',
    toolkitBreathingExhale: 'Exhale',
    toolkitBreathingStart: 'Start Session',
    toolkitBreathingStop: 'Stop',
    toolkitBreathingCycles: 'Cycles',
    toolkitSoundscapeRain: 'Gentle Rain',
    toolkitSoundscapeOcean: 'Ocean Waves',
    toolkitSoundscapeForest: 'Forest Ambience',
    toolkitSoundscapeWhiteNoise: 'White Noise',
    toolkitSoundscapePlay: 'Play',
    toolkitSoundscapePause: 'Pause',
    toolkitSoundscapeVolume: 'Volume',
    toolkitJournalPlaceholder: 'Write your thoughts... (stored locally only)',
    toolkitJournalSave: 'Save Entry',
    toolkitJournalSaved: 'Saved',
    toolkitJournalEmpty: 'No journal entries yet.',

    // Crisis Button
    crisisBtnLabel: 'Need to talk now?',
    crisisBtnAria: 'Open crisis resources',

    // Privacy Centre
    privacyTitle: 'Privacy Centre',
    privacyConsent: 'Data Consent',
    privacyConsentDesc: 'Control what data Samarth AI can access',
    privacyVisibility: 'Who Can See What',
    privacyVisibilityDesc: 'Understand data visibility at a glance',
    privacyExport: 'Export My Data',
    privacyExportDesc: 'Download all your data in JSON format',
    privacyDelete: 'Delete My Data',
    privacyDeleteDesc: 'Permanently remove all your data from Samarth AI',
    privacyCommandNote: 'Command/unit leadership NEVER sees individual data. Aggregates require minimum 10 personnel.',
    privacySourceWearable: 'Wearable Vitals',
    privacySourceHealthConnect: 'Health Connect',
    privacySourceAssessments: 'Psychological Assessments',
    privacySourceMedical: 'Medical Records',
    privacySourceJournal: 'Private Journal',
    privacySourceLocation: 'Location',
    privacyShareCounsellor: 'Share with Counsellor',
    privacyShareCommand: 'Share with Command (Never enabled for individual data)',
    privacyAllowed: 'Allowed',
    privacyDenied: 'Not allowed',
    privacyPartial: 'Partial / Aggregated',
    privacyExportReady: 'Your data is ready. Click to download.',
    privacyDeleteConfirm: 'This will permanently delete ALL your data. This cannot be undone.',
    privacyDeleteFinalConfirm: 'Type "DELETE" to confirm',

    // History
    historyTitle: 'History',
    historyAll: 'All',
    historyAssessments: 'Assessments',
    historyVitals: 'Vitals',
    historyMedical: 'Medical',
    historyConsults: 'Consults',
    historyJournal: 'Journal',
    historyNoEntries: 'No history entries yet.',

    // Counsellor Console
    counsellorTitle: 'Counsellor Console',
    counsellorCases: 'Referred Personnel',
    counsellorTrend: 'Trend',
    counsellorTriage: 'Triage List',
    counsellorNotes: 'Private Notes',
    counsellorNoCases: 'No referred personnel with consent.',
    counsellorImproving: 'Improving',
    counsellorStable: 'Stable',
    counsellorDeclining: 'Declining',
    counsellorSaveNotes: 'Save Notes',

    // Unit Dashboard
    unitTitle: 'Unit Welfare Dashboard',
    unitCohortSize: 'Cohort Size',
    unitParticipation: 'Participation Rate',
    unitSupportUtil: 'Support Utilisation',
    unitDistressDist: 'Distress Distribution',
    unitTrend: 'Trend',
    unitSuppressed: 'Groups below 10 personnel are suppressed',
    unitNoData: 'No unit data available.',

    // Common
    commonDaysAgo: 'days ago',
    commonHoursAgo: 'hours ago',
    commonJustNow: 'Just now',
    commonToday: 'Today',
    commonYesterday: 'Yesterday',
    commonThisWeek: 'This week',
    commonLastWeek: 'Last week',
    commonThisMonth: 'This month',
    commonLastMonth: 'Last month',
    commonNever: 'Never',
    commonUnknown: 'Unknown',
    commonOptional: 'Optional',
    commonRequired: 'Required'
  },

  hi: {
    // ---- General ----
    appName: 'समर्थ AI',
    tagline: 'प्रारंभिक तनाव पहचान। गोपनीय सहायता।',
    loading: 'लोड हो रहा है...',
    error: 'कुछ गलत हो गया',
    retry: 'पुनः प्रयास करें',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    delete: 'हटाएं',
    edit: 'संपादित करें',
    view: 'देखें',
    close: 'बंद करें',
    back: 'वापस',
    next: 'आगे',
    submit: 'जमा करें',
    confirm: 'पुष्टि करें',
    yes: 'हाँ',
    no: 'नहीं',
    ok: 'ठीक है',
    done: 'हो गया',
    search: 'खोजें',
    filter: 'फ़िल्टर',
    sort: 'क्रमबद्ध करें',
    export: 'निर्यात करें',
    import: 'आयात करें',
    download: 'डाउनलोड',
    upload: 'अपलोड',
    refresh: 'ताज़ा करें',
    sync: 'सिंक',
    settings: 'सेटिंग्स',
    profile: 'प्रोफ़ाइल',
    logout: 'साइन आउट',
    login: 'साइन इन',
    register: 'रजिस्टर',

    // ---- Navigation ----
    navDashboard: 'डैशबोर्ड',
    navVitals: 'दैनिक वाइटल्स',
    navDistress: 'तनाव संकेतक',
    navAssessments: 'आकलन',
    navMedical: 'चिकित्सा रिकॉर्ड',
    navConsults: 'विशेषज्ञ परामर्श',
    navToolkit: 'लचीलापन टूलकिट',
    navPrivacy: 'गोपनीयता केंद्र',
    navHistory: 'इतिहास',
    navCounsellor: 'काउंसलर कंसोल',
    navUnit: 'यूनिट डैशबोर्ड',

    // ---- Landing Page ----
    heroTitle: 'सैनिक और पुलिस चुपचाप पीड़ा सहते हैं।',
    heroSubtitle: 'समर्थ AI वीयरेबल्स से तनाव को जल्दी पहचानता है और गोपनीय सहायता देता है।',
    heroCta: 'पायलट का अनुरोध करें',
    heroDisclaimer: 'नैदानिक उपकरण नहीं। निगरानी नहीं। केवल ऑप्ट-इन।',

    problemTitle: 'समस्या',
    problemDesc: 'वर्दीधारी कर्मियों को अनोखे तनावों का सामना करना पड़ता है — ऑपरेशनल टेम्पो, अलगाव, आघात — लेकिन कलंक और करियर की चिंताएं मदद मांगने से रोकती हैं। शुरुआती संकेत संकट तक अनदेखे रह जाते हैं।',

    howItWorksTitle: 'यह कैसे काम करता है',
    step1Title: 'निरंतर निगरानी',
    step1Desc: 'वीयरेबल वाइटल्स (HR, HRV, SpO₂, नींद, कदम, त्वचा तापमान) + नैदानिक डेटा + मान्य मनोवैज्ञानिक आकलन।',
    step2Title: 'प्रारंभिक अंतर्दृष्टि',
    step2Desc: 'पारदर्शी डेमो मॉडल शारीरिक रुझानों और स्व-रिपोर्ट को एक कोमल बैंड में जोड़ता है: स्थिर / निगरानी / सहायता की आवश्यकता।',
    step3Title: 'गोपनीय सहायता',
    step3Desc: 'ऑप्ट-इन काउंसलर, टेली-मानस 14416, या विशेषज्ञों को रूटिंग। कमांड कभी भी व्यक्तिगत डेटा नहीं देखता।',

    trustTitle: 'भरोसा और गोपनीयता',
    trustPoints: [
      'हर डेटा स्रोत के लिए ऑप्ट-इन सहमति',
      'कमांड कभी भी व्यक्तिगत डेटा नहीं देखता',
      'DPDP अधिनियम 2023 के अनुरूप — कभी भी निर्यात करें और हटाएं',
      'हर एस्केलेशन में मानव लूप में',
      'इस डेमो में सभी डेटा सिमुलेटेड है'
    ],

    audienceTitle: 'के लिए बनाया गया',
    audiencePersonnel: 'कर्मी',
    audiencePersonnelDesc: 'दैनिक वाइटल्स, आकलन, टूलकिट, संकट बटन — सभी गोपनीय।',
    audienceFamilies: 'परिवार',
    audienceFamiliesDesc: 'मनोशिक्षा, रेफरल मार्गदर्शन, संकट संसाधन।',
    audienceCommanders: 'कमांडर',
    audienceCommandersDesc: 'केवल अनाम यूनिट समुच्चय। न्यूनतम 10 कर्मी। कोई नाम नहीं।',
    audienceClinicians: 'चिकित्सक',
    audienceCliniciansDesc: 'रुझानों, ट्राइज सूची, निजी नोट्स के साथ रेफरल केस।',

    faqTitle: 'अक्सर पूछे जाने वाले प्रश्न',
    faq1Q: 'क्या यह एक चिकित्सा नैदानिक उपकरण है?',
    faq1A: 'नहीं। समर्थ AI केवल प्रारंभिक तनाव संकेतक है। यह किसी भी स्थिति का निदान नहीं करता। "निदान नहीं" स्थायी रूप से दिखाया जाता है।',
    faq2Q: 'मेरा डेटा कौन देख सकता है?',
    faq2A: 'केवल आप और आपके ऑप्ट-इन काउंसलर। कमांड/यूनिट नेतृत्व कभी भी व्यक्तिगत डेटा नहीं देखता। समुच्चय के लिए न्यूनतम 10 कर्मी।',
    faq3Q: 'अगर मुझे "सहायता की आवश्यकता" मिले तो क्या होगा?',
    faq3A: 'आपको गोपनीय विकल्प दिखते हैं: टेली-मानस 14416, आपके यूनिट काउंसलर, या विशेषज्ञ बुक करें। कोई स्वचालित एस्केलेशन नहीं।',
    faq4Q: 'क्या मेरा वीयरेबल डेटा संग्रहीत होता है?',
    faq4A: 'केवल आपकी सहमति से। आप गोपनीयता केंद्र में प्रति-स्रोत टॉगल नियंत्रित करते हैं। कभी भी निर्यात या हटाएं।',
    faq5Q: 'कौन से आकलन उपयोग किए जाते हैं?',
    faq5A: 'PSS-10 (perceived stress), GAD-7 (anxiety), PHQ-9 (depression), and a COPSOQ-inspired workplace conditions demo survey.',

    pilotTitle: 'पायलट का अनुरोध करें',
    pilotDesc: 'अपनी यूनिट में समर्थ AI तैनात करें। केवल फ्रंट-एंड डेमो — बैकएंड एकीकरण अनुरोध पर उपलब्ध।',
    pilotName: 'पूरा नाम',
    pilotEmail: 'आधिकारिक ईमेल',
    pilotUnit: 'यूनिट / फॉर्मेशन',
    pilotRole: 'भूमिका',
    pilotMessage: 'आवश्यकताएं',
    pilotSubmit: 'अनुरोध जमा करें',
    pilotSuccess: 'अनुरोध जमा किया गया। हम 48 घंटों के भीतर संपर्क करेंगे।',

    footerDisclaimer: 'समर्थ AI वर्दीधारी कर्मियों के लिए एक गोपनीय प्रारंभिक-तनाव पहचान प्लेटफॉर्म है। नैदानिक उपकरण नहीं। निगरानी नहीं। इस डेमो में सभी डेटा सिमुलेटेड है। टेली-मानस 14416 सत्यापित। आपातकाल: 112।',

    // ---- Personnel App ----
    appWelcome: 'वापस स्वागत है',
    appSyncing: 'वीयरेबल्स सिंक हो रहे हैं...',
    appLastSync: 'अंतिम सिंक',
    appSimulatedData: 'सभी डेटा सिमुलेटेड है',

    // Vitals
    vitalsTitle: 'दैनिक वाइटल्स',
    vitals24h: '24 घंटे',
    vitals7d: '7 दिन',
    vitals30d: '30 दिन',
    vitalsHeartRate: 'हृदय गति',
    vitalsHRV: 'HRV (RMSSD)',
    vitalsSpO2: 'SpO₂',
    vitalsSleep: 'नींद',
    vitalsSteps: 'कदम',
    vitalsSkinTemp: 'त्वचा तापमान',
    vitalsSyncHistory: 'सिंक इतिहास',
    vitalsSource: 'स्रोत',
    vitalsWearable: 'वीयरेबल',
    vitalsHealthConnect: 'हेल्थ कनेक्ट',
    vitalsManual: 'मैन्युअल प्रविष्टि',
    vitalsSynced: 'सिंक किया गया',
    vitalsPending: 'लंबित',
    vitalsFailed: 'विफल',
    vitalsNoData: 'अभी तक कोई वाइटल्स डेटा नहीं। अपना वीयरेबल सिंक करें।',

    // Distress Indicator
    distressTitle: 'प्रारंभिक तनाव संकेतक',
    distressSteady: 'स्थिर',
    distressWatch: 'निगरानी',
    distressSupport: 'सहायता की आवश्यकता',
    distressConfidence: 'विश्वास',
    distressDrivers: 'मुख्य कारक',
    distressWeeklyChange: 'पिछले सप्ताह से क्या बदला',
    distressDisclaimer: 'निदान नहीं।',
    distressBandSteadyDesc: 'शारीरिक रुझान और आकलन सामान्य सीमा के भीतर।',
    distressBandWatchDesc: 'कुछ संकेतक बढ़े हुए तनाव का सुझाव देते हैं। टूलकिट का उपयोग करने या काउंसलर से बात करने पर विचार करें।',
    distressBandSupportDesc: 'कई संकेतक बढ़े हुए हैं। नीचे गोपनीय सहायता विकल्प उपलब्ध हैं।',

    // Assessments
    assessmentsTitle: 'मनोवैज्ञानिक आकलन',
    assessmentsGAD7: 'GAD-7 (चिंता)',
    assessmentsPHQ9: 'PHQ-9 (अवसाद)',
    assessmentsPSS10: 'PSS-10 (Perceived Stress)',
    assessmentsCOPSOQ: 'COPSOQ (कार्य तनाव)',
    assessmentsTake: 'आकलन लें',
    assessmentsRetake: 'फिर से लें',
    assessmentsHistory: 'इतिहास',
    assessmentsScore: 'स्कोर',
    assessmentsSeverity: 'गंभीरता',
    assessmentsDate: 'तारीख',
    assessmentsMinimal: 'न्यूनतम',
    assessmentsMild: 'हल्का',
    assessmentsModerate: 'मध्यम',
    assessmentsSevere: 'गंभीर',
    assessmentsProvisional: 'अनंतिम',
    assessmentsHigh: 'उच्च',
    assessmentsLowStress: 'कम तनाव',
    assessmentsModerateStress: 'मध्यम तनाव',
    assessmentsHighStress: 'उच्च तनाव',
    assessmentsQuestion: 'प्रश्न',
    assessmentsOption0: 'बिल्कुल नहीं',
    assessmentsOption1: 'कई दिन',
    assessmentsOption2: 'आधे से अधिक दिन',
    assessmentsOption3: 'लगभग हर दिन',
    assessmentsSubmit: 'आकलन जमा करें',
    assessmentsDisclaimer: 'ये स्क्रीनिंग उपकरण हैं, निदान नहीं। परिणामों पर स्वास्थ्य पेशेवर से चर्चा करें।',
    assessmentsTODO: 'TODO: आधिकारिक लाइसेंस के खिलाफ आइटम शब्दावली सत्यापित करें',

    // Crisis Screen
    crisisTitle: 'आप मायने रखते हैं। सहायता अभी यहाँ है।',
    crisisSubtitle: 'आपकी प्रतिक्रिया इंगित करती है कि आपको कठिन विचार आ रहे होंगे। आपको इसका अकेले सामना नहीं करना पड़ेगा।',
    crisisTelemanas: 'टेली-मानस',
    crisisTelemanasDesc: 'राष्ट्रीय मानसिक स्वास्थ्य हेल्पलाइन — 24/7, गोपनीय',
    crisisEmergency: 'आपातकाल',
    crisisEmergencyDesc: 'तत्काल खतरा — पुलिस, अग्निशमन, एम्बुलेंस',
    crisisCounsellor: 'यूनिट काउंसलर',
    crisisCounsellorDesc: 'आपके नियुक्त गोपनीय काउंसलर',
    crisisChat: 'काउंसलर से चैट करें',
    crisisBack: 'मैं सुरक्षित हूँ, वापस जाएं',

    // Medical Records
    medicalTitle: 'चिकित्सा रिकॉर्ड',
    medicalAnnual: 'वार्षिक चिकित्सा मूल्यांकन',
    medicalBlood: 'रक्त जांच',
    medicalLipid: 'लिपिड प्रोफाइल',
    medicalUpload: 'रिकॉर्ड अपलोड करें',
    medicalView: 'विवरण देखें',
    medicalParameter: 'पैरामीटर',
    medicalValue: 'मान',
    medicalUnit: 'इकाई',
    medicalRefRange: 'संदर्भ सीमा',
    medicalStatus: 'स्थिति',
    medicalNormal: 'सामान्य',
    medicalHigh: 'उच्च',
    medicalLow: 'कम',
    medicalNoRecords: 'अभी तक कोई चिकित्सा रिकॉर्ड अपलोड नहीं किया गया।',

    // Specialist Consults
    consultsTitle: 'विशेषज्ञ परामर्श',
    consultsBook: 'परामर्श बुक करें',
    consultsUpcoming: 'आगामी',
    consultsPast: 'पिछले',
    consultsDoctor: 'डॉक्टर',
    consultsSpeciality: 'विशेषता',
    consultsMode: 'मोड',
    consultsDate: 'तारीख',
    consultsTime: 'समय',
    consultsAnonymous: 'गुमनाम',
    consultsVideo: 'वीडियो',
    consultsAudio: 'ऑडियो',
    consultsInPerson: 'व्यक्तिगत',
    consultsSample: 'नमूना डॉक्टर',
    consultsSelectDoctor: 'डॉक्टर चुनें',
    consultsSelectDate: 'तारीख चुनें',
    consultsSelectTime: 'समय चुनें',
    consultsConfirm: 'बुकिंग पुष्टि करें',
    consultsBooked: 'बुक किया गया',
    consultsCompleted: 'पूरा हुआ',
    consultsCancelled: 'रद्द किया गया',
    consultsNoBookings: 'अभी तक कोई परामर्श बुक नहीं।',

    // Resilience Toolkit
    toolkitTitle: 'लचीलापन टूलकिट',
    toolkitBreathing: 'निर्देशित श्वास',
    toolkitSoundscapes: 'ध्वनिपटल',
    toolkitJournal: 'निजी जर्नल',
    toolkitBreathingInhale: 'श्वास लें',
    toolkitBreathingHold: 'रोकें',
    toolkitBreathingExhale: 'श्वास छोड़ें',
    toolkitBreathingStart: 'सत्र शुरू करें',
    toolkitBreathingStop: 'रोकें',
    toolkitBreathingCycles: 'चक्र',
    toolkitSoundscapeRain: 'हल्की बारिश',
    toolkitSoundscapeOcean: 'समुद्र की लहरें',
    toolkitSoundscapeForest: 'जंगल परिवेश',
    toolkitSoundscapeWhiteNoise: 'व्हाइट नॉइज़',
    toolkitSoundscapePlay: 'चलाएं',
    toolkitSoundscapePause: 'रोकें',
    toolkitSoundscapeVolume: 'आवाज़',
    toolkitJournalPlaceholder: 'अपने विचार लिखें... (केवल स्थानीय रूप से संग्रहीत)',
    toolkitJournalSave: 'प्रविष्टि सहेजें',
    toolkitJournalSaved: 'सहेजा गया',
    toolkitJournalEmpty: 'अभी तक कोई जर्नल प्रविष्टि नहीं।',

    // Crisis Button
    crisisBtnLabel: 'बात करने की ज़रूरत है?',
    crisisBtnAria: 'संकट संसाधन खोलें',

    // Privacy Centre
    privacyTitle: 'गोपनीयता केंद्र',
    privacyConsent: 'डेटा सहमति',
    privacyConsentDesc: 'नियंत्रित करें कि समर्थ AI किन डेटा तक पहुँच सकता है',
    privacyVisibility: 'कौन क्या देख सकता है',
    privacyVisibilityDesc: 'डेटा दृश्यता को एक नज़र में समझें',
    privacyExport: 'मेरा डेटा निर्यात करें',
    privacyExportDesc: 'अपना सारा डेटा JSON प्रारूप में डाउनलोड करें',
    privacyDelete: 'मेरा डेटा हटाएं',
    privacyDeleteDesc: 'समर्थ AI से अपना सारा डेटा स्थायी रूप से हटाएं',
    privacyCommandNote: 'कमांड/यूनिट नेतृत्व कभी भी व्यक्तिगत डेटा नहीं देखता। समुच्चय के लिए न्यूनतम 10 कर्मी।',
    privacySourceWearable: 'वीयरेबल वाइटल्स',
    privacySourceHealthConnect: 'हेल्थ कनेक्ट',
    privacySourceAssessments: 'मनोवैज्ञानिक आकलन',
    privacySourceMedical: 'चिकित्सा रिकॉर्ड',
    privacySourceJournal: 'निजी जर्नल',
    privacySourceLocation: 'स्थान',
    privacyShareCounsellor: 'काउंसलर के साथ साझा करें',
    privacyShareCommand: 'कमांड के साथ साझा करें (व्यक्तिगत डेटा के लिए कभी सक्षम नहीं)',
    privacyAllowed: 'अनुमत',
    privacyDenied: 'अनुमत नहीं',
    privacyPartial: 'आंशिक / समुच्चय',
    privacyExportReady: 'आपका डेटा तैयार है। डाउनलोड करने के लिए क्लिक करें।',
    privacyDeleteConfirm: 'यह आपके सभी डेटा को स्थायी रूप से हटा देगा। इसे पूर्ववत नहीं किया जा सकता।',
    privacyDeleteFinalConfirm: 'पुष्टि करने के लिए "DELETE" टाइप करें',

    // History
    historyTitle: 'इतिहास',
    historyAll: 'सभी',
    historyAssessments: 'आकलन',
    historyVitals: 'वाइटल्स',
    historyMedical: 'चिकित्सा',
    historyConsults: 'परामर्श',
    historyJournal: 'जर्नल',
    historyNoEntries: 'अभी तक कोई इतिहास प्रविष्टि नहीं।',

    // Counsellor Console
    counsellorTitle: 'काउंसलर कंसोल',
    counsellorCases: 'रेफर्ड कर्मी',
    counsellorTrend: 'रुझान',
    counsellorTriage: 'ट्राइज सूची',
    counsellorNotes: 'निजी नोट्स',
    counsellorNoCases: 'सहमति वाले कोई रेफर्ड कर्मी नहीं।',
    counsellorImproving: 'सुधर रहा है',
    counsellorStable: 'स्थिर',
    counsellorDeclining: 'गिर रहा है',
    counsellorSaveNotes: 'नोट्स सहेजें',

    // Unit Dashboard
    unitTitle: 'यूनिट कल्याण डैशबोर्ड',
    unitCohortSize: 'समूह आकार',
    unitParticipation: 'भागीदारी दर',
    unitSupportUtil: 'सहायता उपयोग',
    unitDistressDist: 'तनाव वितरण',
    unitTrend: 'रुझान',
    unitSuppressed: '10 कर्मियों से कम के समूह दबाए गए हैं',
    unitNoData: 'कोई यूनिट डेटा उपलब्ध नहीं।',

    // Common
    commonDaysAgo: 'दिन पहले',
    commonHoursAgo: 'घंटे पहले',
    commonJustNow: 'अभी',
    commonToday: 'आज',
    commonYesterday: 'कल',
    commonThisWeek: 'इस सप्ताह',
    commonLastWeek: 'पिछले सप्ताह',
    commonThisMonth: 'इस महीने',
    commonLastMonth: 'पिछले महीने',
    commonNever: 'कभी नहीं',
    commonUnknown: 'अज्ञात',
    commonOptional: 'वैकल्पिक',
    commonRequired: 'आवश्यक'
  }
};

// ---- i18n Module ----
class I18n {
  constructor() {
    this.locale = 'en';
    this.fallbackLocale = 'en';
    this.listeners = new Set();
    this.init();
  }

  init() {
    // Load from localStorage
    const stored = localStorage.getItem('samarth_locale');
    if (stored && translations[stored]) {
      this.locale = stored;
    } else {
      // Detect browser language
      const browserLang = navigator.language.split('-')[0];
      if (translations[browserLang]) {
        this.locale = browserLang;
      }
    }
    this.applyLocale();
  }

  applyLocale() {
    document.documentElement.lang = this.locale;
    document.documentElement.dir = this.locale === 'hi' ? 'rtl' : 'ltr';
    this.notifyListeners();
  }

  setLocale(locale) {
    if (translations[locale]) {
      this.locale = locale;
      localStorage.setItem('samarth_locale', locale);
      this.applyLocale();
      return true;
    }
    return false;
  }

  getLocale() {
    return this.locale;
  }

  t(key, params = {}) {
    const keys = key.split('.');
    let value = translations[this.locale];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Fallback to English
        value = translations[this.fallbackLocale];
        for (const fk of keys) {
          if (value && typeof value === 'object' && fk in value) {
            value = value[fk];
          } else {
            return key; // Return key if not found
          }
        }
        break;
      }
    }

    // Interpolate params
    if (typeof value === 'string') {
      return value.replace(/\{\{(\w+)\}\}/g, (match, param) => params[param] || match);
    }

    return value || key;
  }

  // Subscribe to locale changes
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners() {
    this.listeners.forEach(cb => cb(this.locale));
  }

  // Get all available locales
  getLocales() {
    return Object.keys(translations);
  }

  // Check if RTL
  isRTL() {
    return this.locale === 'hi';
  }
}

// Singleton instance
const i18n = new I18n();

// Export for module usage
export default i18n;
export { translations };
export function t(key, params) { return i18n.t(key, params); }
export function setLocale(locale) { return i18n.setLocale(locale); }
export function getLocale() { return i18n.getLocale(); }
export function subscribe(callback) { return i18n.subscribe(callback); }
