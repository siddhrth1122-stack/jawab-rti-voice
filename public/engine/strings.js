// Fixed wording, word for word from D-1, D-7, D-17, D-19, D-24, D-27, D-28 and D-33.
// Each pair is { hi, en }. Only the Hindi line is spoken.

export const S = {
  legal: {
    hi: 'Jawab आपका RTI आवेदन ड्राफ़्ट करता है। यह कानूनी सलाह नहीं देता।',
    en: 'Jawab drafts your RTI application. It does not give legal advice.',
  },
  privacy: { // D-40, with {X} for D-38 and D-39
    hi: 'Jawab आपकी जानकारी (नाम, पता, फ़ोन) और आपके पिछले RTI सिर्फ़ इसी ब्राउज़र में सेव करता है, किसी सर्वर पर नहीं। आपकी आवाज़ Google (Chrome) या Wispr Flow को जाती है, ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है, और AI मोड में टेक्स्ट Anthropic को जाता है।',
    en: "Jawab saves your details (name, address, phone) and your past RTIs only in this browser, not on any server. Your voice goes to Google (Chrome) or Wispr Flow, the text the app reads aloud may go to Google's voice service, and in AI mode the text goes to Anthropic.",
  },
  opening: {
    hi: 'अपनी अटकी हुई अर्ज़ी के बारे में बताइए: किस चीज़ के लिए आवेदन किया था, जैसे PF, पासपोर्ट, टैक्स रिफंड या पेंशन, और अब तक क्या हुआ। आवेदन नंबर और तारीख़ याद हो तो वह भी बताइए।',
    en: 'Tell me about your stuck application: what you applied for, such as PF, passport, tax refund or pension, and what has happened so far. If you remember the application number and date, say those too.',
  },
  micDenied: {
    hi: 'माइक की अनुमति नहीं मिली। ब्राउज़र की सेटिंग में इस साइट के लिए माइक चालू करें, फिर दोबारा कोशिश करें।',
    en: 'Microphone permission was denied. Allow the microphone for this site in your browser settings, then try again.',
  },
  notHeard: {
    hi: 'माफ़ कीजिए, सुनाई नहीं दिया। फिर से बोलिए।',
    en: "Sorry, I didn't catch that. Please speak again.",
  },
  noHindiVoice: {
    hi: 'इस ब्राउज़र में हिंदी आवाज़ उपलब्ध नहीं है, सवाल स्क्रीन पर पढ़ें।',
    en: 'No Hindi voice in this browser; read the questions on screen.',
  },
  stateMatter: {
    hi: 'यह राज्य सरकार का मामला लगता है। Jawab अभी केवल केंद्र सरकार के विभागों के लिए RTI बनाता है, और RTI Online पर राज्य के आवेदन वापस कर दिए जाते हैं।',
    en: 'This looks like a state government matter. Jawab drafts RTIs for central bodies only, and RTI Online returns state applications.',
  },
  otherLanguage: {
    hi: 'अभी कृपया हिंदी या अंग्रेज़ी में बोलिए।',
    en: 'For now, please speak in Hindi or English.',
  },
  notUnderstood: {
    hi: "माफ़ कीजिए, समझ नहीं आया। आप नंबर, तारीख़, विभाग बदल सकते हैं या किसी सवाल को हटा सकते हैं। या 'ठीक है' बोलिए।",
    en: "Sorry, I didn't understand. You can change the number, date or department, or remove a question. Or say 'theek hai'.",
  },
  editNote: {
    hi: 'RTI Online के टेक्स्ट बॉक्स में पेस्ट करने के बाद आप टेक्स्ट वहीं बदल सकते हैं।',
    en: 'You can edit the text in the RTI Online text box after pasting it.',
  },
  refuseLastQuestion: {
    hi: 'कम से कम एक सवाल रहना ज़रूरी है, इसलिए यह सवाल नहीं हटाया जा सकता।',
    en: 'At least one question must remain, so this question cannot be removed.',
  },
  sttSpeakAgain: {
    hi: 'आवाज़ को टेक्स्ट में बदलने में दिक्कत हुई। कृपया फिर से बोलिए।',
    en: 'There was a problem turning your voice into text. Please speak again.',
  },
  sttNoFallback: {
    hi: "आवाज़ को टेक्स्ट में नहीं बदला जा सका, और इस ब्राउज़र में दूसरा तरीका नहीं है। 'फिर कोशिश करें' दबाइए।",
    en: "Your voice could not be turned into text, and this browser has no other way to do it. Press 'Try again'.",
  },
  noSttKeyLine: 'Speech to text: key not set.',
  noStt: {
    hi: 'इस ब्राउज़र में आवाज़ पहचानने की सुविधा नहीं है, Chrome में खोलें।',
    en: 'This browser cannot recognise speech; open it in Chrome.',
  },
  pataNahiLine: {
    hi: "अगर याद नहीं, तो 'पता नहीं' बोलिए।",
    en: "If you don't remember, say 'pata nahi'.",
  },
  pension: {
    hi: 'कौन सी पेंशन? PF वाली (EPS) पेंशन, केंद्र सरकार की नौकरी वाली पेंशन, या NPS?',
    en: 'Which pension: PF (EPS) pension, central government service pension, or NPS?',
  },
  fee: { hi: 'फ़ीस: ₹10', en: 'Fee: Rs 10' },
  bpl: {
    hi: 'BPL कार्ड वालों को कोई फ़ीस नहीं देनी होती; RTI Online पर BPL टिक करें और BPL कार्ड या प्रमाणपत्र अपलोड करें।',
    en: 'BPL card holders pay no fee; tick BPL on RTI Online and upload the BPL card or certificate.',
  },
  fileToday: {
    hi: 'यह RTI आज ही RTI Online पर फ़ाइल करें। रिमाइंडर आज से 30 दिन बाद का है।',
    en: 'File this RTI on RTI Online today. The reminder is set for 30 days from today.',
  },
  // spec §3.11.7: PF order block (pf on the stuck path only). Line 2 has no {N}: research.md records no N (cut 4).
  orderTitle: { hi: 'आपका PF कैसे निकलवाएँ, क्रम से', en: 'Getting your PF released, in order' },
  orderLine1: { hi: '1. आज: नीचे दी गई शिकायत EPFO के शिकायत पोर्टल पर दर्ज करें।', en: '1. Today: file the complaint below on the EPFO grievance portal.' },
  orderLine1NoComplaint: { hi: '1. आज: EPFO के शिकायत पोर्टल पर शिकायत दर्ज करें।', en: '1. Today: file a complaint on the EPFO grievance portal.' },
  orderLine2: { hi: '2. अगर हल न हो, तो नीचे दिया RTI, RTI Online पर फ़ाइल करें।', en: '2. If it is not resolved, file the RTI below on RTI Online.' },
  // spec §3.11.7 grievance block ([cut 5]).
  grievanceTitle: { hi: 'EPFO शिकायत पोर्टल के लिए शिकायत (अंग्रेज़ी में)', en: 'Complaint for the EPFO grievance portal (in English)' },
  portalNotChecked: { hi: 'Jawab ने यह पोर्टल ख़ुद नहीं जाँचा है।', en: 'Jawab has not checked this portal itself.' },
  copyComplaint: { hi: 'शिकायत कॉपी करें', en: 'Copy complaint' },
  seeComplaint: { hi: 'शिकायत का टेक्स्ट देखें', en: 'See the complaint text' },
  notGivenNote: {
    hi: 'अगर आपके पास यह जानकारी है, तो सबमिट करने से पहले इसे RTI Online के टेक्स्ट बॉक्स में जोड़ दें।',
    en: 'If you have this information, add it in the RTI Online text box before submitting.',
  },
  readyYes: { hi: 'फ़ाइल करने के लिए तैयार: हाँ', en: 'Ready to file: Yes' },
  readyNo: { hi: 'फ़ाइल करने के लिए तैयार: नहीं', en: 'Ready to file: No' },
  questionsHeader: { hi: 'RTI में ये सवाल होंगे।', en: 'The RTI will ask these questions.' },
  readbackClose: {
    hi: "अगर सब सही है, तो 'ठीक है' बोलिए। कुछ बदलना है, तो बताइए।",
    en: "If everything is right, say 'theek hai'. If something needs changing, tell me.",
  },
  ministryLabel: { hi: 'मंत्रालय/विभाग', en: 'Ministry/Department' },
  authorityLabel: { hi: 'लोक प्राधिकरण', en: 'Public Authority' },
  holdReady: { hi: 'दबाइए और बोलिए', en: 'Tap and speak' }, // D-43
  holdListening: { hi: 'बोलिए… रोकने के लिए फिर दबाइए', en: 'Listening… tap again to stop' },
  holdWorking: { hi: 'सोच रहा हूँ…', en: 'Working…' },
  holdSpeaking: { hi: 'बोल रहा हूँ… जवाब के लिए दबाइए', en: 'Speaking… tap to reply' },
  copyHi: { hi: 'हिंदी टेक्स्ट कॉपी करें', en: 'Copy Hindi text' },
  copyEn: { hi: 'अंग्रेज़ी टेक्स्ट कॉपी करें', en: 'Copy English text' },
  openRtiOnline: { hi: 'RTI Online खोलें (नए टैब में)', en: 'Open RTI Online (new tab)' }, // 30 Nov night, Siddharth
  copied: { hi: 'कॉपी हो गया', en: 'Copied' },
  copyFailed: { hi: 'कॉपी नहीं हुआ। टेक्स्ट चुनकर खुद कॉपी करें।', en: 'Copy failed. Select the text and copy it yourself.' },
  icsButton: { hi: '30 दिन का रिमाइंडर डाउनलोड करें', en: 'Download 30-day reminder (.ics)' },
  tryAgain: { hi: 'फिर कोशिश करें', en: 'Try again' },
  startAgain: { hi: 'फिर से शुरू करें', en: 'Start again' },
  changeOffice: { hi: 'दफ़्तर बदलें', en: 'Change the office' }, // §3.11.6 [cut 2]
  // D-36 "how it works" strip (main screen only, not spoken).
  strip1: { hi: 'बटन दबाइए और अपनी समस्या बोलिए, या लिखिए।', en: 'Tap the button and tell your problem, or type it.' }, // D-43
  strip2: { hi: 'Jawab के सवालों के जवाब दें।', en: "Answer Jawab's questions." },
  strip3: { hi: 'RTI कॉपी करें और RTI Online पर फ़ाइल करें।', en: 'Copy the RTI and file it on RTI Online.' },
  // D-36 next-step overrides (reissued in D-43), the D-43 setup line and the step-6 line.
  nextMic: {
    hi: "अब: ब्राउज़र में माइक की अनुमति दें और 'फिर कोशिश करें' दबाइए, या नीचे लिखिए।",
    en: "Now: allow the microphone in your browser and press 'Try again', or type below.",
  },
  nextNoStt: { hi: 'अब: यह पेज Chrome में खोलें, या नीचे लिखिए।', en: 'Now: open this page in Chrome, or type below.' },
  nextSetup: { hi: 'अब: पहले ऊपर दिए विकल्प चुनिए।', en: 'Now: first choose the options above.' },
  nextOutputDone: {
    hi: 'हो गया। अगर 30 दिन में जवाब न आए, तो रिमाइंडर के अगले दिन से पहली अपील कर सकते हैं।',
    en: 'Done. If no reply comes in 30 days, you can file a first appeal from the day after the reminder.',
  },
  // D-37 summary card.
  summaryTitle: { hi: 'सारांश', en: 'Summary' },
  summaryCase: { hi: 'मामला', en: 'Case' },
  summaryGoesTo: { hi: 'कहाँ जाएगा', en: 'Goes to' },
  summaryDate: { hi: 'आवेदन की तारीख़', en: 'Date applied' },
  summaryFee: { hi: 'फ़ीस', en: 'Fee' },
  summaryFeeValue: { hi: '₹10', en: 'Rs 10' },
  notGivenShort: { hi: 'नहीं बताया गया', en: 'Not given' },
  // D-38 my details (priority 2).
  myDetails: { hi: 'मेरी जानकारी', en: 'My details' },
  detailsExplain: {
    hi: 'यह जानकारी आपके RTI के अंत में जुड़ेगी। यह सिर्फ़ इसी ब्राउज़र में सेव होगी। ब्राउज़र का डेटा साफ़ करने पर यह मिट जाएगी।',
    en: "These details are added at the end of your RTI. They are saved only in this browser. Clearing this browser's data deletes them.",
  },
  detailsNext: { hi: "अब: बटन दबाकर बोलिए या लिखिए, या 'छोड़ें' दबाइए।", en: "Now: tap the button and speak or type, or press 'Skip'." }, // D-43
  detailsEnglishLine: { // D-48
    hi: "RTI Online के लिए नाम और पता अंग्रेज़ी अक्षरों में दें: 'English' चुनकर बोलिए या अंग्रेज़ी में लिखिए।",
    en: 'For RTI Online, give your name and address in English letters: choose English and speak, or type in English.',
  },
  promptName: { hi: 'अपना पूरा नाम बोलिए।', en: 'Say your full name.' },
  promptAddress: { hi: 'अपना पूरा पता बोलिए, पिन कोड के साथ।', en: 'Say your full address, with PIN code.' },
  promptMobile: { hi: 'अपना 10 अंकों का मोबाइल नंबर बोलिए।', en: 'Say your 10-digit mobile number.' },
  labelName: { hi: 'नाम', en: 'Name' },
  labelAddress: { hi: 'पता', en: 'Address' },
  labelMobile: { hi: 'मोबाइल', en: 'Mobile' },
  skip: { hi: 'छोड़ें', en: 'Skip' },
  skipped: { hi: 'नहीं दिया', en: 'Skipped' },
  speakAgain: { hi: 'फिर से बोलें', en: 'Speak again' },
  save: { hi: 'सेव करें', en: 'Save' },
  saved: { hi: 'सेव हो गया', en: 'Saved' },
  deleteDetails: { hi: 'मेरी जानकारी मिटाएँ', en: 'Delete my details' },
  confirmDelete: { hi: 'पक्का मिटाएँ?', en: 'Confirm delete' },
  back: { hi: 'वापस', en: 'Back' },
  addDetails: { hi: 'अपनी जानकारी RTI में जोड़ें', en: 'Add my details to the RTI' },
  mobileMessage: {
    hi: 'मोबाइल नंबर में 10 अंक नहीं मिले। एक-एक अंक साफ़ बोलिए।',
    en: 'The mobile number did not have 10 digits. Say each digit clearly.',
  },
  storageFailed: {
    hi: 'इस ब्राउज़र में सेव नहीं हो सका। यह सिर्फ़ अभी के लिए इस्तेमाल होगा।',
    en: 'Could not save in this browser. It will be used for this visit only.',
  },
  // D-39 My RTIs (priority 3).
  myRtisButton: { hi: 'मेरे RTI ({n})', en: 'My RTIs ({n})' },
  myRtis: { hi: 'मेरे RTI', en: 'My RTIs' },
  rtisExplain: {
    hi: 'ये RTI सिर्फ़ इसी ब्राउज़र में सेव हैं। ब्राउज़र का डेटा साफ़ करने पर ये मिट जाएँगे।',
    en: "These RTIs are saved only in this browser. Clearing this browser's data deletes them.",
  },
  rtisEmpty: { hi: 'अभी कोई RTI सेव नहीं है।', en: 'No saved RTIs yet.' },
  appealReminder: { hi: 'अपील रिमाइंडर', en: 'Appeal reminder' },
  deleteRti: { hi: 'यह RTI मिटाएँ', en: 'Delete this RTI' },
  deleteAll: { hi: 'सब मिटाएँ', en: 'Delete all' },
  rtiSaveFailed: { hi: "इस RTI को 'मेरे RTI' में सेव नहीं किया जा सका।", en: 'This RTI could not be saved to My RTIs.' },
  pastRtisNote: {
    hi: "पिछले RTI में लिखी जानकारी इससे नहीं मिटेगी; उन्हें 'मेरे RTI' में मिटाएँ।",
    en: 'Details already in past RTIs are not removed; delete those in My RTIs.',
  },
  // 29 Nov (D-42, D-44, D-45, D-46, D-47, D-48).
  langLabel: { hi: 'बोलने की भाषा', en: 'Speaking language' },
  langHi: { hi: 'हिंदी', en: 'Hindi' },
  langEn: { hi: 'English', en: 'English or Hinglish' },
  numberQuestion: { hi: 'क्या आपके पास आवेदन या रेफ़रेंस नंबर है?', en: 'Do you have an application or reference number?' },
  numberYes: { hi: 'हाँ, है', en: 'Yes' },
  numberNo: { hi: 'नहीं है', en: 'No' },
  dontHaveDate: { hi: 'मुझे तारीख़ याद नहीं', en: "I don't remember the date" },
  acceptButton: { hi: 'ठीक है, आगे बढ़ें', en: 'Looks right, continue' }, // D-45 P2
  keepReady: { // D-49
    hi: 'शुरू करने से पहले तैयार रखें: ईमेल आईडी (OTP के लिए), मोबाइल नंबर, पिन कोड, और BPL हों तो BPL कार्ड की PDF।',
    en: 'Before you start, keep ready: your email ID (for the OTP), mobile number, PIN code, and a PDF of your BPL card if you are BPL.',
  },
  typeLabel: { hi: 'या यहाँ लिखिए', en: 'Or type here' },
  send: { hi: 'भेजें', en: 'Send' },
  panelHeading: { hi: 'आपका मामला अब तक', en: 'Your case so far' },
  panelHasNumber: { hi: 'नंबर है?', en: 'Have a number?' },
  panelYes: { hi: 'हाँ', en: 'Yes' },
  panelNo: { hi: 'नहीं', en: 'No' },
  panelStory: { hi: 'आपकी बात', en: 'Your story' },
  panelAnswers: { hi: 'आपके जवाब', en: 'Your answers' },
  stillNeeded: { hi: 'अभी बाकी', en: 'Still needed' },
  pasteEnglishLine: { hi: 'RTI Online पर यही अंग्रेज़ी टेक्स्ट पेस्ट करें।', en: 'Paste this English text on RTI Online.' },
  hindiPostLine: {
    hi: 'हिंदी टेक्स्ट सिर्फ़ डाक से भेजने या प्रिंट करने के लिए है। RTI Online हिंदी अक्षर नहीं लेता।',
    en: 'The Hindi text is for sending by post or printing only. RTI Online does not accept Hindi letters.',
  },
  // 29 Nov walkthrough (D-53, D-54, D-56, D-58).
  dontHaveOne: { hi: 'नहीं है', en: "Don't have one" },
  readbackCloseEn: { // D-54, English chosen
    hi: "अगर सब सही है, तो 'हाँ' बोलिए। कुछ बदलना है, तो बताइए।",
    en: "If everything is right, say 'yes'. If something needs changing, tell me.",
  },
  readbackNextEn: { // D-54, English chosen
    hi: "अब: सही हो तो बटन दबाकर 'हाँ' बोलिए या लिखिए। कुछ बदलना हो तो बोलिए या लिखिए, जैसे 'तारीख़ बदलो'।",
    en: "Now: if it is right, tap the button and say 'yes', or type it. To change something, say or type it, for example 'change the date'.",
  },
  yearQuestion: { hi: 'आपने किस साल में आवेदन किया था?', en: 'Which year did you apply in?' },
  dontHaveYear: { hi: 'मुझे साल याद नहीं', en: "I don't remember the year" },
  statePortal: { // D-58: shown, not spoken
    hi: 'राज्य के मामलों के लिए अपने राज्य के RTI पोर्टल पर (अगर है) आवेदन करें, या उस विभाग के जन सूचना अधिकारी को डाक से RTI आवेदन भेजें, राज्य की तय फ़ीस के साथ।',
    en: "For state matters, apply on your state's RTI portal if it has one, or post an RTI application to the Public Information Officer of that department with the fee set by your state.",
  },
  // 30 Nov evening (D-70): fold labels, shown, not spoken.
  noticesFold: { hi: 'कानूनी सूचना और निजता', en: 'Legal notice and privacy' },
  englishFold: { hi: 'अंग्रेज़ी टेक्स्ट देखें', en: 'See the English text' },
  hindiFold: { hi: 'हिंदी टेक्स्ट देखें', en: 'See the Hindi text' },
  // §3.11.2 (12 Dec): the status line of a pf follow-up round and its buttons (D-45 style).
  statusLine: { hi: 'और क्या आपका क्लेम खारिज हुआ था या अभी लंबित है?', en: 'And was your claim rejected, or is it still pending?' },
  statusRejected: { hi: 'खारिज हुआ', en: 'Rejected' },
  statusPending: { hi: 'अभी लंबित है', en: 'Still pending' },
  statusDontKnow: { hi: 'पता नहीं', en: "Don't know" },
  officeLabel: { hi: 'EPFO दफ़्तर', en: 'EPFO office' }, // §3.11.2, §3.11.5
  // §3.11.5 (12 Dec): identifier prompts, one per prompt, with this button; the 12.13 UAN message.
  dontHaveThis: { hi: 'मेरे पास यह नहीं है', en: "I don't have this" },
  uanTwelve: { hi: 'UAN में 12 अंक होते हैं। कृपया फिर से बताइए।', en: 'UAN has 12 digits. Please say it again.' },
  identifierPrompts: {
    pf_uan: { hi: 'कृपया अपना UAN बताइए।', en: 'Please tell me your UAN.' },
    pf_office: { hi: 'आपका PF किस शहर के EPFO दफ़्तर में है?', en: "Which city's EPFO office is your PF with?" },
    passport_file: { hi: 'आपकी रसीद पर पासपोर्ट फ़ाइल नंबर होता है। वह बताइए।', en: 'Your receipt shows a passport file number. Please tell me it.' },
    passport_psk: { hi: 'आपने किस पासपोर्ट सेवा केंद्र में आवेदन किया था?', en: 'At which Passport Seva Kendra did you apply?' },
    itr_ay: { hi: 'रिफंड किस असेसमेंट ईयर का है, जैसे 2025-26?', en: 'Which assessment year is the refund for, for example 2025-26?' },
    civil_pension_department: { hi: 'आप किस मंत्रालय या विभाग से रिटायर हुए?', en: 'Which ministry or department did you retire from?' },
    nps_employer: { hi: 'आपका NPS किस नियोक्ता या नोडल दफ़्तर से है?', en: 'Which employer or nodal office is your NPS with?' },
    esi_employer: { hi: 'आपकी कंपनी (नियोक्ता) का नाम क्या है?', en: "What is your employer's name?" },
    esi_branch: { hi: 'आपकी ESIC शाखा किस जगह है?', en: 'Where is your ESIC branch?' },
    aadhaar_centre: { hi: 'आपने किस जगह के आधार केंद्र पर आवेदन किया था?', en: "At which place's Aadhaar centre did you apply?" },
    post_office: { hi: 'किस डाकघर से भेजा था या खाता खोला था?', en: 'Which post office did you send it from, or open the account at?' },
  },
  stepsFold: { hi: 'RTI Online पर फ़ाइल करने के 8 कदम', en: '8 steps to file on RTI Online' },
};

// D-54 read-back next-step line: the English-mode line, or the D-43 line with the date example after "No".
export function readbackNext(lang, numberNo) {
  if (lang === 'en') return S.readbackNextEn;
  if (!numberNo) return FRAMES.readback.next;
  return {
    hi: FRAMES.readback.next.hi.replace("'नंबर बदलो'", "'तारीख़ बदलो'"),
    en: FRAMES.readback.next.en.replace("'number badlo'", "'tareekh badlo'"),
  };
}

// D-45 "don't have" button for the number; n is the D-17 {N} label pair.
export function dontHaveNumber(n) {
  return { hi: `मेरे पास ${n.hi} नहीं है`, en: `I don't have the ${n.en}` };
}

// D-48 left-out message for a name or address field, or (§3.11, 12 Dec) a field given by its label pair.
export function leftOutMessage(field) {
  const w = typeof field === 'object' ? field : field === 'name' ? { hi: 'नाम', en: 'name' } : { hi: 'पता', en: 'address' };
  return {
    hi: `आपके ${w.hi} में ऐसे अक्षर हैं जो RTI Online नहीं लेता, इसलिए यह अंग्रेज़ी टेक्स्ट में नहीं जोड़ा गया। RTI Online के फ़ॉर्म में इसे अलग से भरें, या 'मेरी जानकारी' में इसे अंग्रेज़ी अक्षरों में लिखें।`,
    en: `Your ${w.en} has characters RTI Online does not accept, so it was left out of the English text. Fill it in the RTI Online form, or type it in English letters in My details.`,
  };
}

// D-48 line under a failed check 6.
export function changeCharsLine(chars) {
  const c = chars.join(' ');
  return {
    hi: `RTI Online पर पेस्ट करने के बाद ये अक्षर वहीं बदलें: ${c}`,
    en: `After pasting on RTI Online, change these characters there: ${c}`,
  };
}

// D-38 applicant block words, appended to both texts when details are saved.
export const DETAILS_BLOCK = {
  hi: { close: 'भवदीय,', applicant: 'आवेदक:', name: 'नाम:', address: 'पता:', phone: 'मोबाइल:' },
  en: { close: 'Yours faithfully,', applicant: 'Applicant:', name: 'Name:', address: 'Address:', phone: 'Mobile:' },
};

// D-36 step tracker names, steps 1 to 6.
export const STEP_NAMES = [
  { hi: 'बोलिए', en: 'Speak' },
  { hi: 'सवालों के जवाब', en: 'Answer questions' },
  { hi: 'ड्राफ़्ट जाँचिए', en: 'Check the draft' },
  { hi: 'स्वीकार या सुधार', en: 'Accept or correct' },
  { hi: 'कॉपी और फ़ाइल', en: 'Copy and file' },
  { hi: 'रिमाइंडर', en: 'Reminder' },
];

export function trackerText(n) {
  const name = STEP_NAMES[n - 1];
  return { hi: `चरण ${n} / 6: ${name.hi}`, en: `Step ${n} of 6: ${name.en}` };
}

// D-36 headings, explanation lines and next-step lines, by screen. explain null: the screen's own
// content is the explanation (the D-27 line on the main screen, the D-7d/D-7e message on no-draft).
export const FRAMES = {
  main: {
    heading: { hi: 'अपनी अटकी अर्ज़ी के लिए RTI बनाइए', en: 'Make an RTI for your stuck application' },
    explain: null,
    next: { // D-43, once the D-42 and D-44 options are chosen
      hi: 'अब: बटन दबाइए और अपनी बात बोलिए, फिर रोकने के लिए दोबारा दबाइए। या नीचे लिखिए।',
      en: 'Now: tap the button and tell your story, then tap again to stop. Or type it below.',
    },
  },
  followup: {
    heading: { hi: 'कुछ और जानकारी चाहिए', en: 'A few more details needed' },
    explain: { hi: 'RTI पूरा करने के लिए Jawab को ये बातें चाहिए।', en: 'Jawab needs these facts to complete the RTI.' },
    next: { // D-43
      hi: "अब: बटन दबाकर जवाब बोलिए या लिखिए। जो जानकारी आपके पास नहीं है, उसका 'नहीं है' वाला बटन दबाइए।",
      en: "Now: tap the button and say your answer, or type it. For anything you don't have, tap its 'don't have' button.",
    },
  },
  readback: {
    heading: { hi: 'अपना RTI जाँचिए', en: 'Check your RTI' },
    explain: { hi: 'Jawab ने आपकी बात से यह ड्राफ़्ट बनाया है।', en: 'Jawab made this draft from what you said.' },
    next: { // D-43
      hi: "अब: सही हो तो बटन दबाकर 'ठीक है' बोलिए या लिखिए। कुछ बदलना हो तो बोलिए या लिखिए, जैसे 'नंबर बदलो'।",
      en: "Now: if it is right, tap the button and say 'theek hai', or type it. To change something, say or type it, for example 'number badlo'.",
    },
  },
  output: {
    heading: { hi: 'आपका RTI ड्राफ़्ट', en: 'Your RTI draft' },
    explain: {
      hi: 'नीचे RTI का टेक्स्ट, यह कहाँ जाएगा और फ़ाइल करने के कदम हैं।',
      en: 'Below are the RTI text, where it goes and the steps to file it.',
    },
    next: {
      hi: 'अब: टेक्स्ट कॉपी करें, नीचे दिए कदमों से RTI Online पर फ़ाइल करें, फिर 30 दिन का रिमाइंडर डाउनलोड करें।',
      en: 'Now: copy the text, file it on RTI Online using the steps below, then download the 30-day reminder.',
    },
  },
  nodraft: {
    heading: { hi: 'यह RTI अभी नहीं बन सकता', en: 'This RTI cannot be made yet' },
    explain: null,
    next: { hi: "अब: 'फिर से शुरू करें' दबाइए।", en: "Now: press 'Start again'." },
  },
};

export const GENERIC_NUMBER_LABEL = { hi: 'आवेदन या क्लेम नंबर', en: 'application or claim number' };

// D-17 follow-up table. Key: missing facts in the order case, number, date.
const FOLLOWUP = {
  'case': (n) => ({
    hi: 'कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है?',
    en: 'Please tell me which department or office your application is with.',
  }),
  'number': (n) => ({
    hi: `कृपया बताइए, आपका ${n.hi} क्या है?`,
    en: `Please tell me your ${n.en}.`,
  }),
  'date': (n) => ({
    hi: 'कृपया बताइए, आपने आवेदन किस तारीख़ को किया था?',
    en: 'Please tell me the date you applied.',
  }),
  'case+number': (n) => ({
    hi: `कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, और आपका ${n.hi} क्या है?`,
    en: `Please tell me which department or office your application is with, and your ${n.en}.`,
  }),
  'case+date': (n) => ({
    hi: 'कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, और आपने आवेदन किस तारीख़ को किया था?',
    en: 'Please tell me which department or office your application is with, and the date you applied.',
  }),
  'number+date': (n) => ({
    hi: `कृपया बताइए, आपका ${n.hi} क्या है, और आपने आवेदन किस तारीख़ को किया था?`,
    en: `Please tell me your ${n.en}, and the date you applied.`,
  }),
  'case+number+date': (n) => ({
    hi: `कृपया बताइए, आपका आवेदन किस विभाग या दफ़्तर में है, आपका ${n.hi} क्या है, और आपने आवेदन किस तारीख़ को किया था?`,
    en: `Please tell me which department or office your application is with, your ${n.en}, and the date you applied.`,
  }),
};

export function followupPrompt(missing, numberLabel) {
  const key = ['case', 'number', 'date'].filter((f) => missing.includes(f)).join('+');
  const fn = FOLLOWUP[key];
  return fn ? fn(numberLabel || GENERIC_NUMBER_LABEL) : null;
}

export function twoCasePrompt(a, b) {
  return {
    hi: `आपने दो मामले बताए: ${a.label_hi} और ${b.label_hi}। एक RTI में एक ही मामला होगा। पहले कौन सा?`,
    en: `You described two cases: ${a.label_en} and ${b.label_en}. One RTI covers one case. Which first?`,
  };
}

export function noMatchMessage(rows) {
  return {
    hi: `माफ़ कीजिए, यह मामला अभी Jawab में नहीं है। Jawab अभी इन आठ मामलों के लिए RTI बनाता है: ${rows.map((r) => r.label_hi).join(', ')}।`,
    en: `Sorry, Jawab does not handle this case yet. Jawab drafts RTIs for these eight cases: ${rows.map((r) => r.label_en).join(', ')}.`,
  };
}

// D-6 check display names, numbered 1 to 6.
export const CHECK_NAMES = {
  1: { hi: 'एक मामला चुना गया', en: 'One case selected' },
  2: { hi: 'आपने ड्राफ़्ट स्वीकार किया', en: 'You accepted the draft' },
  3: { hi: 'टेक्स्ट में कोई खाली जगह नहीं', en: 'No blanks left in the text' },
  4: { hi: '3000 अक्षरों के भीतर', en: 'Within 3000 characters' },
  5: { hi: 'कम से कम एक सवाल', en: 'At least one question' },
  6: { hi: 'RTI Online के अक्षर', en: 'RTI Online characters' }, // D-48
};

export const DATE_FACT = { hi: 'आवेदन की तारीख़', en: 'date applied' };
export const YEAR_FACT = { hi: 'आवेदन का साल', en: 'year applied' }; // D-56 (label not given in D-56)
export const DEPARTMENT_FACT = { hi: 'विभाग', en: 'department' };

export function notGivenLine(facts) {
  return {
    hi: `नहीं बताया गया: ${facts.map((f) => f.hi).join(', ')}`,
    en: `Not given: ${facts.map((f) => f.en).join(', ')}`,
  };
}

// AC-28 filing steps (D-48).
export function filingSteps(row) {
  return [
    { hi: 'rtionline.gov.in खोलें और "Submit Request" चुनें।', en: 'Open rtionline.gov.in and choose "Submit Request".' },
    { hi: 'दिशानिर्देश पढ़ें, सहमति का बॉक्स टिक करें और आगे बढ़ें।', en: 'Read the guidelines, tick the box to accept them, and continue.' },
    { hi: 'अपना ईमेल आईडी (ज़रूरी), मोबाइल नंबर और स्क्रीन पर दिखा सुरक्षा कोड भरें, फिर ईमेल पर आया OTP डालें।', en: 'Enter your email ID (required), mobile number and the security code shown, then enter the OTP sent to your email.' },
    {
      hi: `मंत्रालय/विभाग "${row.ministry_department}" चुनें, फिर लोक प्राधिकरण "${row.public_authority}" चुनें।`,
      en: `Choose the Ministry/Department "${row.ministry_department}", then the Public Authority "${row.public_authority}".`,
    },
    { hi: 'अपना नाम, पता, पिन कोड, नागरिकता और BPL हाँ/नहीं भरें।', en: 'Enter your name, address, PIN code, citizenship and whether you are BPL.' },
    { hi: 'कॉपी किया हुआ अंग्रेज़ी RTI टेक्स्ट अनुरोध के टेक्स्ट बॉक्स में पेस्ट करें। हिंदी टेक्स्ट वहाँ पेस्ट न करें।', en: 'Paste the copied English RTI text into the request text box. Do not paste the Hindi text there.' },
    { hi: '₹10 नेट बैंकिंग, कार्ड या UPI से भरें, या BPL टिक करें और अपना BPL कार्ड या प्रमाणपत्र अपलोड करें।', en: 'Pay Rs 10 by net banking, card or UPI, or tick BPL and upload your BPL card or certificate.' },
    { hi: 'सबमिट करें और दिखाया गया पंजीकरण नंबर (registration number) लिख लें। पुष्टि ईमेल और SMS से भी आती है।', en: 'Submit, and note the registration number shown. Confirmation also comes by email and SMS.' },
  ];
}

// D-1 questions, numbered 1 to 4 in their original order.
export const QUESTIONS = {
  en: {
    1: 'The current status of my above application, and the date-wise progress made on it from the date of receipt to the date of your reply, including the movement of the file.',
    2: 'The names and designations of the officers who handled my application at each stage.',
    3: 'The time limit prescribed for this service under your Citizens Charter or the applicable rules, with a copy of the relevant page.', // D-48
    4: 'The action taken, if any, on the delay in deciding my application beyond that time limit, and the name and designation of the officer responsible for deciding it.',
  },
  hi: {
    1: 'मेरे उपरोक्त आवेदन की वर्तमान स्थिति, तथा आवेदन प्राप्ति की तारीख से आपके उत्तर की तारीख तक उस पर हुई तारीख-वार प्रगति, फ़ाइल की आवाजाही सहित।',
    2: 'उन अधिकारियों के नाम और पदनाम जिन्होंने प्रत्येक चरण पर मेरे आवेदन पर कार्य किया।',
    3: 'आपके नागरिक चार्टर या लागू नियमों के अंतर्गत इस सेवा के लिए निर्धारित समय-सीमा, संबंधित पृष्ठ की प्रति सहित।',
    4: 'उस समय-सीमा से अधिक हुई देरी पर की गई कार्रवाई, यदि कोई हो, तथा मेरे आवेदन पर निर्णय लेने के लिए उत्तरदायी अधिकारी का नाम और पदनाम।',
  },
};

// §3.11.2 (12 Dec): R1-R4, the pf questions when the status is rejected, numbered 1 to 4.
export const QUESTIONS_R = {
  en: {
    1: 'A copy of each order or note by which my above claim was rejected, and the reasons for each rejection recorded in the file.',
    2: 'The rule, circular or instruction relied on for each rejection, with a copy of the relevant part.',
    3: 'The names and designations of the officers who decided each rejection.',
    4: 'The current status of my above claim, and the date-wise progress made on it from the date of receipt to the date of your reply, including the movement of the file.',
  },
  hi: {
    1: 'मेरे उपरोक्त दावे को खारिज करने वाले प्रत्येक आदेश या नोट की प्रति, तथा फ़ाइल में दर्ज प्रत्येक अस्वीकृति के कारण।',
    2: 'प्रत्येक अस्वीकृति के लिए जिस नियम, परिपत्र या निर्देश का सहारा लिया गया, उसके संबंधित अंश की प्रति सहित।',
    3: 'प्रत्येक अस्वीकृति का निर्णय लेने वाले अधिकारियों के नाम और पदनाम।',
    4: 'मेरे उपरोक्त दावे की वर्तमान स्थिति, तथा दावा प्राप्ति की तारीख से आपके उत्तर की तारीख तक उस पर हुई तारीख-वार प्रगति, फ़ाइल की आवाजाही सहित।',
  },
};

// §3.11.5: each case's identifiers, in the table order, with their labels. The Aadhaar number is never asked.
export const IDENTIFIERS = {
  pf: [{ key: 'pf_uan', label: { hi: 'UAN', en: 'UAN' } }, { key: 'pf_office', label: { hi: 'EPFO दफ़्तर', en: 'EPFO office' } }],
  passport: [
    { key: 'passport_file', label: { hi: 'पासपोर्ट फ़ाइल नंबर', en: 'Passport file number' }, afterNoOnly: true }, // Open question 52
    { key: 'passport_psk', label: { hi: 'पासपोर्ट सेवा केंद्र', en: 'Passport Seva Kendra' } },
  ],
  itr: [{ key: 'itr_ay', label: { hi: 'असेसमेंट ईयर', en: 'Assessment year' } }],
  civil_pension: [{ key: 'civil_pension_department', label: { hi: 'जिस विभाग से रिटायर हुए', en: 'Department retired from' } }],
  nps: [{ key: 'nps_employer', label: { hi: 'नियोक्ता या नोडल दफ़्तर', en: 'Employer or nodal office' } }],
  esi: [{ key: 'esi_employer', label: { hi: 'नियोक्ता', en: 'Employer' } }, { key: 'esi_branch', label: { hi: 'ESIC शाखा', en: 'ESIC branch' } }],
  aadhaar: [{ key: 'aadhaar_centre', label: { hi: 'आधार केंद्र', en: 'Aadhaar centre' } }],
  post: [{ key: 'post_office', label: { hi: 'डाकघर', en: 'Post office' } }],
};

// §3.11.5 progress facts: fixed sentences, in this order, for the cases listed.
export const PROGRESS = {
  passport_done: { cases: ['passport'], en: 'Police verification has been completed.', hi: 'पुलिस वेरिफिकेशन पूरा हो चुका है।' },
  passport_not_done: { cases: ['passport'], en: 'Police verification has not been done yet.', hi: 'पुलिस वेरिफिकेशन अभी तक नहीं हुआ है।' },
  itr_everified: { cases: ['itr'], en: 'I have e-verified the return.', hi: 'मैंने रिटर्न ई-वेरिफाई कर दिया है।' },
  aadhaar_biometric: { cases: ['aadhaar'], en: 'My biometrics have been taken.', hi: 'मेरा बायोमेट्रिक लिया जा चुका है।' },
  documents: { cases: ['passport', 'itr', 'civil_pension', 'nps', 'esi', 'aadhaar', 'post'], en: 'I have submitted the documents.', hi: 'मैंने दस्तावेज़ जमा कर दिए हैं।' },
};

export const MONTHS_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// D-40 privacy line with the D-64 and D-66 substitutions (D-67 Q-17: the provider is written "Sarvam AI").
export const PROVIDER_NAME = 'Sarvam AI';
export function privacyPair(config = {}) {
  let { hi, en } = S.privacy;
  if (config.stt) {
    hi = hi.replace('Google (Chrome) या Wispr Flow', `Google (Chrome), Wispr Flow या ${PROVIDER_NAME}`);
    en = en.replace('Google (Chrome) or Wispr Flow', `Google (Chrome), Wispr Flow or ${PROVIDER_NAME}`);
  }
  if (config.tts) { // D-66
    hi = hi.replace('ऐप जो बोलकर सुनाता है उसका टेक्स्ट Google की आवाज़ सेवा को जा सकता है', `ऐप जो बोलकर सुनाता है उसका टेक्स्ट ${PROVIDER_NAME} को जाता है`);
    en = en.replace("the text the app reads aloud may go to Google's voice service", `the text the app reads aloud goes to ${PROVIDER_NAME}`);
  }
  return { hi, en };
}

// ---- Change A: the information path (D-60 to D-63, D-67) ----
export const INFO = {
  pathStuck: { hi: 'मेरा आवेदन अटका है', en: 'My application is stuck' },
  pathInfo: { hi: 'मुझे सरकारी दफ़्तर से जानकारी चाहिए', en: 'I want information from a government office' },
  heading: { hi: 'सरकारी जानकारी के लिए RTI बनाइए', en: 'Make an RTI to get government information' },
  opening: { hi: 'आपको कौन-सी जानकारी चाहिए? अपने शब्दों में बताइए।', en: 'What information do you want? Tell me in your own words.' },
  department: {
    hi: 'यह जानकारी केंद्र सरकार के किस विभाग या दफ़्तर से चाहिए?',
    en: 'Which central government department or office should give this information?',
  },
  noDepartment: { hi: 'विभाग का नाम बताए बिना RTI नहीं बन सकता।', en: 'An RTI cannot be made without the name of the department.' },
  suggest: (x) => ({ hi: `क्या यह सही दफ़्तर है? ${x}`, en: `Is this the right office? ${x}` }), // D-71
  suggestYes: { hi: 'हाँ, यही', en: 'Yes, this one' },
  suggestNo: { hi: 'नहीं, दूसरा बताऊँगा', en: "No, I'll name it" },
  whichOffice: { hi: 'कौन-सा दफ़्तर सही है?', en: 'Which office is right?' }, // §3.11.6 [cut 3]
  latin: { // D-62 without "or choose English and speak" (D-67 Q-7)
    hi: 'RTI Online सिर्फ़ अंग्रेज़ी अक्षर लेता है। कृपया इसे अंग्रेज़ी अक्षरों में लिखिए।',
    en: 'RTI Online accepts only English letters. Please type it in English letters.',
  },
  fieldDepartment: { hi: 'विभाग', en: 'Department' },
  fieldInfo: { hi: 'आपको चाहिए जानकारी', en: 'Information you want' },
  startAgain: { // §3.11.6 [cut 2]: the office now changes without Start again
    hi: "आपकी माँगी जानकारी बदलने के लिए 'फिर से शुरू करें' दबाइए।",
    en: "To change the information you asked for, press 'Start again'.",
  },
  caseLabel: { hi: 'सूचना हेतु आवेदन', en: 'Information request' },
  central: { hi: 'यह सिर्फ़ केंद्र सरकार के विभागों और दफ़्तरों के लिए है।', en: 'This is for central government departments and offices only.' },
  summaryDepartment: { hi: 'विभाग (जैसा आपने बताया)', en: 'Department (as you said it)' }, // D-67 Q-11
  panelOffice: { hi: 'विभाग', en: 'Office' }, // D-67 Q-8
  panelInfo: { hi: 'माँगी गई जानकारी', en: 'Information wanted' },
  nextMain: { // D-67 Q-3
    hi: 'अब माइक दबाइए और बताइए कि किस दफ़्तर से कौन-सी जानकारी चाहिए।',
    en: 'Now tap the mic and say which office you want information from, and what information you want.',
  },
  nextFollowup: { hi: 'माइक दबाकर या लिखकर ऊपर दिए सवाल का जवाब दीजिए।', en: 'Answer the question above by tapping the mic or typing.' }, // D-67 Q-18
};

export function infoTooLong(max) {
  return {
    hi: `यह बहुत लंबा है। कृपया इसे छोटा करके, ज़्यादा से ज़्यादा ${max} अक्षरों में बताइए।`,
    en: `This is too long. Please say it more briefly, in at most ${max} characters.`,
  };
}

export function infoReadbackFact(depHi, depEn) {
  return { hi: `मैंने यह समझा: आप ${depHi} से जानकारी माँग रहे हैं।`, en: `I understood: you are asking ${depEn} for information.` };
}

export function infoDepartmentNote(depHi, depEn) {
  return {
    hi: `विभाग (जैसा आपने बताया): ${depHi}। Jawab ने यह नाम RTI Online पर नहीं जाँचा है।`,
    en: `Department (as you said it): ${depEn}. Jawab has not checked this name on RTI Online.`,
  };
}

export function infoFilingSteps(dep) { // D-63: step 4 replaced
  const steps = filingSteps({ ministry_department: '', public_authority: '' });
  steps[3] = {
    hi: `वह मंत्रालय/विभाग चुनें जो "${dep}" से मेल खाता हो, या जिसके अंतर्गत यह आता हो, फिर उसका लोक प्राधिकरण चुनें।`,
    en: `Choose the Ministry/Department that matches "${dep}", or the ministry it falls under, then its Public Authority.`,
  };
  return steps;
}

// D-67 Q-18: the accept wording of the chosen language, the example "remove question 2", and the Start again line.
export function infoReadbackNext(lang) {
  const base = readbackNext(lang, false);
  return {
    hi: `${base.hi.replace(/'[^']*'।$/, "'सवाल 2 हटाओ'।")} दफ़्तर या जानकारी बदलनी हो तो 'फिर से शुरू करें' दबाइए।`,
    en: `${base.en.replace(/'[^']*'\.$/, "'remove question 2'.")} To change the office or the information, press Start again.`,
  };
}

// spec §3.11.7: the EPFO grievance portal as recorded in docs/research.md section 8 (unverified, 13 Dec 2026).
// limit: the grievance description field's maximum length recorded there.
export const GRIEVANCE_PORTAL = { name: 'EPFiGMS (EPF i-Grievance Management System)', url: 'https://epfigms.gov.in', verified: false, limit: 4000 };
