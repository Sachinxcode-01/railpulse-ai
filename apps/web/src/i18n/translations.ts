import type { CrowdLevel } from "@railpulse/constants";

export type SupportedLocale = "en" | "hi" | "mr";
export type TextScale = "normal" | "large" | "xlarge";

export interface TranslationDictionary {
  localeLabel: string;
  nav: Record<string, string>;
  crowd: Record<CrowdLevel, string>;
  safety: {
    yellowLine: string;
    alightFirst: string;
    doorwayScope: string;
  };
  workflows: {
    exploreLiveRadar: string;
    tryAiScanner: string;
    openGuestDemo: string;
    submitReport: string;
    planJourney: string;
    onlineLabel: string;
    offlineLabel: string;
    offlineBannerTitle: string;
    offlineBannerBody: string;
    staleWarning: string;
    installApp: string;
    languageLabel: string;
    textSizeLabel: string;
    offlineReportGuard: string;
  };
}

export const TRANSLATIONS: Record<SupportedLocale, TranslationDictionary> = {
  en: {
    localeLabel: "English",
    nav: {
      "/": "Overview",
      "/dashboard": "Live Radar",
      "/planner": "Journey Planner",
      "/scanner": "AI Scanner",
      "/heatmaps": "Heatmaps",
      "/network": "Network Map",
      "/demo": "Guest Demo",
      "/design-system": "Design System",
      "/auth": "Account & Security",
      "/admin": "Admin Analytics",
    },
    crowd: {
      low: "Low Crowd",
      moderate: "Moderate Crowd",
      high: "High Crowd",
      severe: "Severe Crowd",
      unknown: "Unknown",
    },
    safety: {
      yellowLine: "Wait behind the yellow platform safety line until the train comes to a complete halt.",
      alightFirst: "Allow alighting commuters to exit before boarding; never board a moving train.",
      doorwayScope: "Visible doorway estimates never represent complete interior coach occupancy.",
    },
    workflows: {
      exploreLiveRadar: "Explore Live Radar",
      tryAiScanner: "Try AI Crowd Scanner",
      openGuestDemo: "Open Guest Demo",
      submitReport: "Submit Crowd Report",
      planJourney: "Plan Crowd-Aware Journey",
      onlineLabel: "Online",
      offlineLabel: "Offline",
      offlineBannerTitle: "Offline Mode — Cached Railway Reference Only",
      offlineBannerBody:
        "You are offline. Static Mumbai station & corridor reference data is cached, but cached crowd observations are never served as live telemetry.",
      staleWarning: "Stale data warning: observations older than 30 minutes are marked Unknown.",
      installApp: "Install App",
      languageLabel: "Language",
      textSizeLabel: "Text Size",
      offlineReportGuard:
        "Offline reports are never auto-uploaded without explicit confirmation and timestamp validation.",
    },
  },
  hi: {
    localeLabel: "हिन्दी",
    nav: {
      "/": "अवलोकन",
      "/dashboard": "लाइव रडार",
      "/planner": "यात्रा योजनाकार",
      "/scanner": "एआई स्कैनर",
      "/heatmaps": "हीटमैप",
      "/network": "नेटवर्क मानचित्र",
      "/demo": "गेस्ट डेमो",
      "/design-system": "डिज़ाइन सिस्टम",
      "/auth": "खाता और सुरक्षा",
      "/admin": "एडमिन एनालिटिक्स",
    },
    crowd: {
      low: "कम भीड़",
      moderate: "मध्यम भीड़",
      high: "अधिक भीड़",
      severe: "अत्यधिक भीड़",
      unknown: "अज्ञात",
    },
    safety: {
      yellowLine: "ट्रेन पूरी तरह रुकने तक प्लेटफॉर्म की पीली सुरक्षा रेखा के पीछे प्रतीक्षा करें।",
      alightFirst: "चढ़ने से पहले उतरने वाले यात्रियों को बाहर निकलने दें; चलती ट्रेन में न चढ़ें।",
      doorwayScope: "दरवाज़े के दृश्य अनुमान कभी भी कोच के पूरे अंदरूनी भीड़ को नहीं दर्शाते।",
    },
    workflows: {
      exploreLiveRadar: "लाइव रडार देखें",
      tryAiScanner: "एआई क्राउड स्कैनर आज़माएं",
      openGuestDemo: "गेस्ट डेमो खोलें",
      submitReport: "भीड़ रिपोर्ट भेजें",
      planJourney: "भीड़-जागरूक यात्रा योजना",
      onlineLabel: "ऑनलाइन",
      offlineLabel: "ऑफ़लाइन",
      offlineBannerTitle: "ऑफ़लाइन मोड — केवल रेलवे संदर्भ डेटा उपलब्ध",
      offlineBannerBody:
        "आप ऑफ़लाइन हैं। स्टेशन और कॉरिडोर की स्थिर जानकारी कैश की गई है, लेकिन पुरानी भीड़ रिपोर्ट को लाइव डेटा के रूप में नहीं दिखाया जाता।",
      staleWarning: "पुराना डेटा चेतावनी: 30 मिनट से अधिक पुरानी रिपोर्ट अज्ञात मानी जाती हैं।",
      installApp: "ऐप इंस्टॉल करें",
      languageLabel: "भाषा",
      textSizeLabel: "टेक्स्ट आकार",
      offlineReportGuard:
        "ऑफ़लाइन रिपोर्ट बिना स्पष्ट पुष्टि और समय-सत्यापन के स्वतः अपलोड नहीं होती हैं।",
    },
  },
  mr: {
    localeLabel: "मराठी",
    nav: {
      "/": "आढावा",
      "/dashboard": "थेट रडार",
      "/planner": "प्रवास नियोजक",
      "/scanner": "एआय स्कॅनर",
      "/heatmaps": "हीटमॅप",
      "/network": "नेटवर्क नकाशा",
      "/demo": "गेस्ट डेमो",
      "/design-system": "डिझाइन सिस्टीम",
      "/auth": "खाते आणि सुरक्षा",
      "/admin": "प्रशासक विश्लेषण",
    },
    crowd: {
      low: "कमी गर्दी",
      moderate: "मध्यम गर्दी",
      high: "जास्त गर्दी",
      severe: "अतिशय गर्दी",
      unknown: "अज्ञात",
    },
    safety: {
      yellowLine: "गाडी पूर्णपणे थांबेपर्यंत फलाटावरील पिवळ्या सुरक्षा रेषेमागे थांबा.",
      alightFirst: "चढण्यापूर्वी उतरणाऱ्या प्रवाशांना बाहेर पडू द्या; चालत्या गाडीत चढू नका.",
      doorwayScope: "दरवाजाजवळील दृश्य अंदाज कधीही डब्यातील संपूर्ण आतील गर्दी दर्शवत नाहीत.",
    },
    workflows: {
      exploreLiveRadar: "थेट रडार पहा",
      tryAiScanner: "एआय गर्दी स्कॅनर वापरा",
      openGuestDemo: "गेस्ट डेमो उघडा",
      submitReport: "गर्दी अहवाल पाठवा",
      planJourney: "गर्दी-जागरूक प्रवास नियोजन",
      onlineLabel: "ऑनलाइन",
      offlineLabel: "ऑफलाइन",
      offlineBannerTitle: "ऑफलाइन मोड — केवळ रेल्वे संदर्भ माहिती उपलब्ध",
      offlineBannerBody:
        "तुम्ही ऑफलाइन आहात. स्थानक व मार्ग संदर्भ माहिती कॅश केलेली आहे, परंतु जुनी गर्दी निरीक्षणे कधीही थेट माहिती म्हणून दाखवली जात नाहीत.",
      staleWarning: "जुनी माहिती इशारा: ३० मिनिटांपेक्षा जुनी निरीक्षणे अज्ञात मानली जातात.",
      installApp: "अ‍ॅप इन्स्टॉल करा",
      languageLabel: "भाषा",
      textSizeLabel: "मजकूर आकार",
      offlineReportGuard:
        "ऑफलाइन अहवाल स्पष्ट पुष्टी आणि वेळ पडताळणीशिवाय आपोआप अपलोड केले जात नाहीत.",
    },
  },
};

export function getTranslation(locale: SupportedLocale): TranslationDictionary {
  return TRANSLATIONS[locale];
}
