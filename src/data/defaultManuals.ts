/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CustomScreenConfig, ManualProject, ManualStep, ScreenKey, VoiceAccent } from '../types';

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
      instruction: 'Describe what the user should tap or check on this screen.',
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
  template: 'blank' | 'mobile-guide' = 'mobile-guide'
): ManualProject {
  const now = new Date().toISOString();

  if (template === 'blank') {
    return {
      id: makeId('manual'),
      title: title.trim() || 'Untitled User Manual',
      description: description.trim(),
      author: author.trim(),
      defaultAccent: 'en-IN',
      defaultRate: 0.75,
      updatedAt: now,
      steps: [createNewStep(1, 'upload')],
    };
  }

  return {
    id: makeId('manual'),
    title: title.trim() || 'Mobile App Walkthrough',
    description: description.trim() || 'Step-by-step illustrated guide with screenshots and voice narration.',
    author: author.trim(),
    defaultAccent: 'hi-IN',
    defaultRate: 0.5,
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
          title: 'Open the App',
          instruction: 'Launch the app on your smartphone and sign in to reach the home screen.',
          voiceover: 'Open the app on your phone and log in to get started.',
          tip: 'Upload your real app screenshot in Screen & Hand.',
        },
        hi: {
          label: 'स्टेप 1',
          title: 'ऐप खोलें',
          instruction: 'अपने फोन पर ऐप खोलें और होम स्क्रीन पर पहुँचने के लिए लॉगिन करें।',
          voiceover: 'अपने फोन पर ऐप खोलें और शुरू करने के लिए लॉगिन करें।',
          tip: 'Screen & Hand टैब में अपना असली स्क्रीनशॉट अपलोड करें।',
        },
      },
      {
        id: makeId('step'),
        duration: 4.5,
        screenType: 'upload',
        fit: 'contain',
        showHand: true,
        handPos: { x: 50, y: 58 },
        en: {
          label: 'Step 2',
          title: 'Tap the Main Action Button',
          instruction: 'Position the pointing hand right on the button users need to tap.',
          voiceover: 'Tap the highlighted button on your screen to continue.',
          tip: 'Click Move Hand below the phone and drag the fingertip onto your button.',
        },
        hi: {
          label: 'स्टेप 2',
          title: 'मुख्य बटन पर टैप करें',
          instruction: 'उंगली को उस बटन पर रखें जिस पर यूज़र को टैप करना है।',
          voiceover: 'आगे बढ़ने के लिए स्क्रीन पर दिखाए गए बटन पर टैप करें।',
          tip: 'फोन के नीचे Move Hand दबाकर उंगली को अपने बटन पर रखें।',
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
          title: 'Done & Confirm',
          instruction: 'Confirm the result on the final screen.',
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

/**
 * Loads the starter SchoolMitra tutorial manual, gracefully migrating any
 * custom screenshots, text edits, or saved hand positions from earlier versions.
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
      // Ignore storage parse error
    }
    try {
      const t = window.localStorage.getItem('schoolmitra_scene_texts_v1');
      if (t) savedTexts = JSON.parse(t);
    } catch {
      // Ignore storage parse error
    }
    try {
      const h = window.localStorage.getItem('schoolmitra_hand_positions_v1');
      if (h) savedHandPos = JSON.parse(h);
    } catch {
      // Ignore storage parse error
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
    description: 'Step-by-step student and parent guide showing how to open Live Classes and join scheduled Zoom sessions.',
    author: 'SchoolMitra Team',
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
