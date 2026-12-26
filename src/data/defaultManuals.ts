/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CustomScreenConfig, ManualPlatform, ManualProject, ManualStep, ScreenKey, VoiceAccent } from '../types';

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createNewStep(index: number, screenType: ManualStep['screenType'] = 'upload'): ManualStep {
  return {
    id: makeId('step'),
    duration: 4.5,
    screenType,
    fit: 'contain',
    showHand: false,
    handPos: { x: 50, y: 55 },
    en: {
      label: `Step ${index}`,
      title: `Action for Step ${index}`,
      instruction: 'Describe what the user should click, tap, or check on this screen.',
      voiceover: '',
      tip: '',
    },
    hi: {
      label: `स्टेप ${index}`,
      title: `स्टेप ${index} का विवरण`,
      instruction: 'यहाँ लिखें कि यूज़र को इस स्क्रीन पर क्या करना है।',
      voiceover: '',
      tip: '',
    },
  };
}

export function createBlankManual(
  title: string,
  description: string,
  author: string,
  template: 'blank' | 'starter-guide' = 'starter-guide',
  platform: ManualPlatform = 'mobile',
  websiteUrl = ''
): ManualProject {
  const now = new Date().toISOString();
  const isWeb = platform === 'web';

  if (template === 'blank') {
    return {
      id: makeId('manual'),
      title: title.trim() || (isWeb ? 'Untitled Web Manual' : 'Untitled Mobile Manual'),
      description: description.trim(),
      author: author.trim(),
      platform,
      websiteUrl: isWeb ? websiteUrl.trim() || 'app.yourwebsite.com' : undefined,
      defaultAccent: 'en-IN',
      defaultRate: 0.75,
      updatedAt: now,
      steps: [createNewStep(1, 'upload')],
    };
  }

  return {
    id: makeId('manual'),
    title: title.trim() || (isWeb ? 'Web Portal Walkthrough' : 'Mobile App Walkthrough'),
    description:
      description.trim() ||
      (isWeb
        ? 'Step-by-step desktop browser guide with screenshots, click pointers, and voice narration.'
        : 'Step-by-step mobile app guide with screenshots, tap pointers, and voice narration.'),
    author: author.trim(),
    platform,
    websiteUrl: isWeb ? websiteUrl.trim() || 'app.yourwebsite.com' : undefined,
    defaultAccent: 'hi-IN',
    defaultRate: 0.75,
    updatedAt: now,
    steps: [
      {
        id: makeId('step'),
        duration: 4.5,
        screenType: 'upload',
        fit: 'contain',
        showHand: false,
        handPos: { x: 50, y: 50 },
        en: {
          label: 'Step 1',
          title: isWeb ? 'Open the Web Portal & Sign In' : 'Open the App',
          instruction: isWeb
            ? 'Open your browser, visit the portal URL, and sign in with your account.'
            : 'Launch the app on your smartphone and sign in to reach the home screen.',
          voiceover: isWeb
            ? 'Open your web browser, visit the portal, and sign in to get started.'
            : 'Open the app on your phone and log in to get started.',
          tip: isWeb
            ? 'Upload a full desktop browser screenshot inside the Screen tab.'
            : 'Upload your real mobile screenshot inside the Screen tab.',
        },
        hi: {
          label: 'स्टेप 1',
          title: isWeb ? 'वेब पोर्टल खोलें और लॉगिन करें' : 'ऐप खोलें',
          instruction: isWeb
            ? 'अपने ब्राउज़र में वेबसाइट खोलें और अपने अकाउंट से लॉगिन करें।'
            : 'अपने फोन पर ऐप खोलें और होम स्क्रीन पर पहुँचने के लिए लॉगिन करें।',
          voiceover: isWeb
            ? 'अपना ब्राउज़र खोलें, वेबसाइट पर जाएँ और शुरू करने के लिए लॉगिन करें।'
            : 'अपने फोन पर ऐप खोलें और शुरू करने के लिए लॉगिन करें।',
          tip: isWeb
            ? 'Screen टैब में अपना डेस्कटॉप स्क्रीनशॉट अपलोड करें।'
            : 'Screen टैब में अपना असली मोबाइल स्क्रीनशॉट अपलोड करें।',
        },
      },
      {
        id: makeId('step'),
        duration: 4.5,
        screenType: 'upload',
        fit: 'contain',
        showHand: true,
        handPos: { x: 52, y: 54 },
        en: {
          label: 'Step 2',
          title: isWeb ? 'Click the Main Action Button' : 'Tap the Main Action Button',
          instruction: isWeb
            ? 'Move the pointing hand right onto the menu link or button users should click.'
            : 'Position the pointing hand right on the button users need to tap.',
          voiceover: isWeb
            ? 'Click the highlighted button on your screen to continue.'
            : 'Tap the highlighted button on your screen to continue.',
          tip: 'Click Move Hand below the preview and drag the fingertip onto your button.',
        },
        hi: {
          label: 'स्टेप 2',
          title: isWeb ? 'मुख्य बटन पर क्लिक करें' : 'मुख्य बटन पर टैप करें',
          instruction: 'उंगली को उस बटन पर रखें जिस पर यूज़र को क्लिक या टैप करना है।',
          voiceover: isWeb
            ? 'आगे बढ़ने के लिए स्क्रीन पर दिखाए गए बटन पर क्लिक करें।'
            : 'आगे बढ़ने के लिए स्क्रीन पर दिखाए गए बटन पर टैप करें।',
          tip: 'प्रीव्यू के नीचे Move Hand दबाकर उंगली को अपने बटन पर रखें।',
        },
      },
      {
        id: makeId('step'),
        duration: 4.5,
        screenType: 'upload',
        fit: 'contain',
        showHand: false,
        handPos: { x: 50, y: 50 },
        en: {
          label: 'Step 3',
          title: 'Confirm & Finish',
          instruction: 'Review the confirmation screen and save any changes.',
          voiceover: 'Great job! You have completed all the steps.',
          tip: '',
        },
        hi: {
          label: 'स्टेप 3',
          title: 'पूरा हुआ',
          instruction: 'अंतिम स्क्रीन पर परिणाम की पुष्टि करें।',
          voiceover: 'बहुत बढ़िया! आपने सभी स्टेप्स पूरे कर लिए हैं।',
          tip: '',
        },
      },
    ],
  };
}

export function createStarterWebManual(): ManualProject {
  return {
    id: 'starter_web_portal_guide',
    title: 'Web Portal User Manual (Sample)',
    description: 'Desktop browser guide template showing how to log in, open dashboards, and download reports.',
    author: 'Documentation Team',
    platform: 'web',
    websiteUrl: 'portal.yourcompany.com',
    defaultAccent: 'hi-IN',
    defaultRate: 0.75,
    updatedAt: new Date().toISOString(),
    steps: [
      {
        id: 'web_step_1',
        duration: 4.5,
        screenType: 'upload',
        fit: 'contain',
        showHand: false,
        handPos: { x: 50, y: 50 },
        en: {
          label: 'Step 1',
          title: 'Sign In to the Web Dashboard',
          instruction: 'Open Chrome or Edge, navigate to the portal address, and enter your email and password.',
          voiceover: 'Open your web browser, go to the portal address, and sign in with your account details.',
          tip: 'Use Ctrl+Shift+S (Windows) or Cmd+Shift+4 (Mac) to capture crisp screenshots.',
        },
        hi: {
          label: 'स्टेप 1',
          title: 'वेब डैशबोर्ड में लॉगिन करें',
          instruction: 'Chrome या Edge ब्राउज़र खोलें, पोर्टल का पता डालें और अपना ईमेल व पासवर्ड भरें।',
          voiceover: 'अपना ब्राउज़र खोलें, पोर्टल पर जाएँ और अपने ईमेल व पासवर्ड से लॉगिन करें।',
          tip: 'साफ स्क्रीनशॉट के लिए Screen टैब में PNG या JPG इमेज अपलोड करें।',
        },
      },
      {
        id: 'web_step_2',
        duration: 5.0,
        screenType: 'upload',
        fit: 'contain',
        showHand: true,
        handPos: { x: 24, y: 38 },
        en: {
          label: 'Step 2',
          title: 'Select the Required Menu Option',
          instruction: 'Click the highlighted navigation link on the sidebar to open the module.',
          voiceover: 'Click the highlighted option on the left menu to open your dashboard section.',
          tip: 'Click Move Hand below the browser frame to drag the pointer onto any menu button.',
        },
        hi: {
          label: 'स्टेप 2',
          title: 'मेनू में सही विकल्प चुनें',
          instruction: 'बांयी तरफ के मेनू में दिखाए गए विकल्प पर क्लिक करें।',
          voiceover: 'आगे बढ़ने के लिए बांयी तरफ के मेनू में दिखाए गए विकल्प पर क्लिक करें।',
          tip: 'Move Hand बटन दबाकर उंगली को अपने बटन पर रखें।',
        },
      },
      {
        id: 'web_step_3',
        duration: 4.5,
        screenType: 'upload',
        fit: 'contain',
        showHand: true,
        handPos: { x: 82, y: 22 },
        en: {
          label: 'Step 3',
          title: 'Save or Export Your Work',
          instruction: 'Click the Export or Save button in the top-right corner to finish.',
          voiceover: 'Click Save or Export in the top right corner, and your task is complete.',
          tip: 'In the Voice tab, you can record your own human voice or upload any MP3 file for free.',
        },
        hi: {
          label: 'स्टेप 3',
          title: 'अपना काम सेव या एक्सपोर्ट करें',
          instruction: 'ऊपर दायीं ओर मौजूद Save या Export बटन पर क्लिक करें।',
          voiceover: 'ऊपर दायीं ओर Save या Export बटन पर क्लिक करें, आपका काम पूरा हो गया है।',
          tip: 'Voice टैब में आप अपनी असली आवाज़ रिकॉर्ड या MP3 फाइल अपलोड कर सकते हैं।',
        },
      },
    ],
  };
}

/**
 * Loads the starter SchoolMitra mobile manual, migrating any prior localStorage
 * custom screenshots, text edits, or saved hand positions automatically.
 */
export function createStarterSchoolMitraManual(): ManualProject {
  let savedScreens: Partial<Record<ScreenKey, CustomScreenConfig>> = {};
  let savedTexts: Record<string, { name?: string; title?: string; subtitle?: string; voiceover?: string }> = {};
  let savedHandPos: Partial<Record<'home' | 'live', { x: number; y: number }>> = {};

  if (typeof window !== 'undefined') {
    try {
      const s = window.localStorage.getItem('schoolmitra_custom_screens_v1');
      if (s) savedScreens = JSON.parse(s);
    } catch {
      // Ignore parse error
    }
    try {
      const t = window.localStorage.getItem('schoolmitra_scene_texts_v1');
      if (t) savedTexts = JSON.parse(t);
    } catch {
      // Ignore parse error
    }
    try {
      const h = window.localStorage.getItem('schoolmitra_hand_positions_v1');
      if (h) savedHandPos = JSON.parse(h);
    } catch {
      // Ignore parse error
    }
  }

  const getLocaleOverride = (sceneId: number, lang: 'en' | 'hi', fallback: ManualStep['en']): ManualStep['en'] => {
    const custom = savedTexts[`${sceneId}:${lang}`];
    if (!custom) return fallback;
    return {
      label: custom.name ?? fallback.label,
      title: custom.title ?? fallback.title,
      instruction: custom.subtitle ?? fallback.instruction,
      voiceover: custom.voiceover ?? fallback.voiceover,
      tip: fallback.tip,
    };
  };

  const getScreenConfig = (key: ScreenKey, defaultPos: { x: number; y: number }) => {
    const uploaded = savedScreens[key];
    if (uploaded?.dataUrl) {
      return {
        screenType: 'upload' as const,
        screenshotDataUrl: uploaded.dataUrl,
        fit: uploaded.fit ?? ('contain' as const),
        handPos: uploaded.hotspot ?? defaultPos,
      };
    }
    const builtInType: ManualStep['screenType'] =
      key === 'home' ? 'builtin-home' : key === 'live' ? 'builtin-live' : 'builtin-zoom';
    return {
      screenType: builtInType,
      screenshotDataUrl: undefined,
      fit: 'contain' as const,
      handPos: key === 'zoom' ? defaultPos : savedHandPos[key] ?? defaultPos,
    };
  };

  const homeCfg = getScreenConfig('home', { x: 80, y: 66 });
  const liveCfg = getScreenConfig('live', { x: 50, y: 55 });
  const zoomCfg = getScreenConfig('zoom', { x: 50, y: 50 });

  return {
    id: 'starter_schoolmitra_live_class',
    title: 'How to Join Live Class in SchoolMitra',
    description: 'Step-by-step student and parent mobile guide showing how to open Live Classes and join scheduled Zoom sessions.',
    author: 'SchoolMitra Team',
    platform: 'mobile',
    defaultAccent: 'hi-IN' as VoiceAccent,
    defaultRate: 0.5,
    updatedAt: new Date().toISOString(),
    steps: [
      {
        id: 'sm_step_1',
        duration: 4.5,
        screenType: homeCfg.screenType,
        screenshotDataUrl: homeCfg.screenshotDataUrl,
        fit: homeCfg.fit,
        showHand: false,
        handPos: homeCfg.handPos,
        en: getLocaleOverride(1, 'en', {
          label: 'Home Intro',
          title: 'How to Join Live Class in SchoolMitra',
          instruction: 'Open the SchoolMitra app on your phone and reach the home dashboard.',
          voiceover: "Today we'll learn how to join a live class using the SchoolMitra app.",
          tip: 'Ensure you have a stable internet connection before joining.',
        }),
        hi: getLocaleOverride(1, 'hi', {
          label: 'होम परिचय',
          title: 'SchoolMitra में Live Class कैसे जॉइन करें',
          instruction: 'अपने फोन पर SchoolMitra ऐप खोलें और होम स्क्रीन पर जाएँ।',
          voiceover: 'आज हम सीखेंगे कि SchoolMitra ऐप से लाइव क्लास कैसे जॉइन करते हैं।',
          tip: 'क्लास जॉइन करने से पहले अच्छा इंटरनेट कनेक्शन सुनिश्चित करें।',
        }),
      },
      {
        id: 'sm_step_2',
        duration: 4.5,
        screenType: homeCfg.screenType,
        screenshotDataUrl: homeCfg.screenshotDataUrl,
        fit: homeCfg.fit,
        showHand: true,
        handPos: homeCfg.handPos,
        en: getLocaleOverride(2, 'en', {
          label: 'Step 1',
          title: 'Open Live Classes',
          instruction: 'Tap the Live Classes icon on your SchoolMitra dashboard.',
          voiceover: 'Open the SchoolMitra app and tap the Live Classes icon on the Home screen.',
          tip: 'Look for the red Live label in the third row of icons.',
        }),
        hi: getLocaleOverride(2, 'hi', {
          label: 'स्टेप 1',
          title: 'Live Classes खोलें',
          instruction: 'होम स्क्रीन पर Live Classes आइकन पर टैप करें।',
          voiceover: 'SchoolMitra ऐप खोलें और होम स्क्रीन पर Live Classes आइकन पर टैप करें।',
          tip: 'होम स्क्रीन पर लाल Live निशान वाला आइकन देखें।',
        }),
      },
      {
        id: 'sm_step_3',
        duration: 5.0,
        screenType: liveCfg.screenType,
        screenshotDataUrl: liveCfg.screenshotDataUrl,
        fit: liveCfg.fit,
        showHand: false,
        handPos: liveCfg.handPos,
        en: getLocaleOverride(3, 'en', {
          label: 'Step 2',
          title: "View Today's Scheduled Class",
          instruction: 'Review subjects, teachers, and scheduled class timings under Today Live Class.',
          voiceover: "You'll see today's scheduled classes with subject, teacher and class timing.",
          tip: 'Verify the subject and start time before tapping Join Class.',
        }),
        hi: getLocaleOverride(3, 'hi', {
          label: 'स्टेप 2',
          title: 'आज की लाइव क्लास देखें',
          instruction: 'Today Live Class सेक्शन में विषय, टीचर का नाम और समय देखें।',
          voiceover: 'यहाँ आपको आज की लाइव क्लास, विषय, टीचर और समय दिखाई देगा।',
          tip: 'जॉइन करने से पहले विषय और क्लास का समय जाँच लें।',
        }),
      },
      {
        id: 'sm_step_4',
        duration: 6.5,
        screenType: liveCfg.screenType,
        screenshotDataUrl: liveCfg.screenshotDataUrl,
        fit: liveCfg.fit,
        showHand: true,
        handPos: liveCfg.handPos,
        en: getLocaleOverride(4, 'en', {
          label: 'Step 3',
          title: 'Tap Join Class',
          instruction: 'Tap the Join Class button to launch Zoom automatically.',
          voiceover: 'Tap Join Class, wait a few seconds, and the Zoom meeting will open automatically. Your class will begin.',
          tip: 'Keep the Zoom app installed on your phone for one-tap joining.',
        }),
        hi: getLocaleOverride(4, 'hi', {
          label: 'स्टेप 3',
          title: 'Join Class पर टैप करें',
          instruction: 'Join Class बटन दबाएँ। कुछ सेकंड में Zoom मीटिंग अपने आप खुल जाएगी।',
          voiceover: 'Join Class पर टैप करें। कुछ सेकंड रुकें, Zoom मीटिंग अपने आप खुल जाएगी और आपकी क्लास शुरू हो जाएगी।',
          tip: 'आसान जॉइनिंग के लिए फोन में Zoom ऐप पहले से इंस्टॉल रखें।',
        }),
      },
      {
        id: 'sm_step_5',
        duration: 4.5,
        screenType: zoomCfg.screenType,
        screenshotDataUrl: zoomCfg.screenshotDataUrl,
        fit: zoomCfg.fit,
        showHand: false,
        handPos: zoomCfg.handPos,
        en: getLocaleOverride(5, 'en', {
          label: 'Finish',
          title: 'Happy Learning!',
          instruction: 'Your virtual classroom is now open. Keep your mic muted unless asked to speak.',
          voiceover: 'And you are ready to learn! Happy learning on SchoolMitra.',
          tip: 'Tap Leave at the top right when your class finishes.',
        }),
        hi: getLocaleOverride(5, 'hi', {
          label: 'समाप्त',
          title: 'हैप्पी लर्निंग!',
          instruction: 'आपकी ऑनलाइन क्लास शुरू हो चुकी है। पूछने पर ही माइक अनम्यूट करें।',
          voiceover: 'अब आप सीखने के लिए तैयार हैं! SchoolMitra पर हैप्पी लर्निंग।',
          tip: 'क्लास खत्म होने पर ऊपर Leave बटन दबाकर बाहर आएँ।',
        }),
      },
    ],
  };
}
