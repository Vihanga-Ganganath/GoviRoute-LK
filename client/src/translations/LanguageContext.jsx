import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";

import en from "./en";
import si from "./si";
import ta from "./ta";

// Available language dictionaries
const dictionaries = {
  EN: en,
  SI: si,
  TA: ta,
};

const locales = {
  EN: "en-GB",
  SI: "si-LK",
  TA: "ta-LK",
};

// Create global language context
const LanguageContext = createContext(null);

function lookupKey(dictionary, key) {
  return key.split(".").reduce((value, part) => value?.[part], dictionary);
}

function interpolate(text, vars) {
  if (!vars || typeof text !== "string") return text;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(vars, name) && vars[name] !== undefined && vars[name] !== null
      ? String(vars[name])
      : match
  );
}

export function LanguageProvider({ children }) {
  // Restore the previously selected language
  const [lang, setLang] = useState(() => {
    const savedLanguage = localStorage.getItem("govi.language");

    return Object.hasOwn(dictionaries, savedLanguage)
      ? savedLanguage
      : "EN";
  });

  // Save language preference
  useEffect(() => {
    localStorage.setItem("govi.language", lang);

    document.documentElement.lang = lang.toLowerCase();
  }, [lang]);

  // Change the selected language
  const changeLanguage = useCallback((language) => {
    if (Object.hasOwn(dictionaries, language)) {
      setLang(language);
    }
  }, []);

  // Retrieve a translation using its key with English fallback and optional interpolation
  const t = useCallback(
    (key, vars) => {
      const value =
        lookupKey(dictionaries[lang], key) ??
        lookupKey(dictionaries.EN, key) ??
        key;
      return interpolate(value, vars);
    },
    [lang]
  );

  // Translate a dictionary entry by group and raw key, falling back to the raw value
  const translateGroup = useCallback(
    (group, rawValue) => {
      if (rawValue === null || rawValue === undefined || rawValue === "") {
        return rawValue;
      }
      const key = String(rawValue).trim();
      const dict = dictionaries[lang]?.[group];
      const fallback = dictionaries.EN?.[group];
      if (dict && Object.hasOwn(dict, key)) return dict[key];
      if (fallback && Object.hasOwn(fallback, key)) return fallback[key];
      return rawValue;
    },
    [lang]
  );

  const translateCrop = useCallback(
    (crop) => translateGroup("crops", crop),
    [translateGroup]
  );

  const translateDistrict = useCallback(
    (district) => translateGroup("districts", district),
    [translateGroup]
  );

  const translateHub = useCallback(
    (hub) => translateGroup("hubs", hub),
    [translateGroup]
  );

  const translateStatus = useCallback(
    (status) => translateGroup("statuses", status),
    [translateGroup]
  );

  const translateChannel = useCallback(
    (channel) => translateGroup("channels", channel),
    [translateGroup]
  );

  const translateResourceType = useCallback(
    (type) => translateGroup("resourceTypes", type),
    [translateGroup]
  );

  const translateUnit = useCallback(
    (unit) => translateGroup("units", unit),
    [translateGroup]
  );

  // Map known backend and platform messages safely to the active language
  const translateMessage = useCallback(
    (msg) => {
      if (!msg || typeof msg !== "string") return msg;
      const trimmed = msg.trim();
      const direct = dictionaries[lang]?.messages?.[trimmed];
      if (direct) return direct;
      if (dictionaries.EN?.messages?.[trimmed]) {
        return dictionaries.EN.messages[trimmed];
      }

      const patterns = [
        [
          /^Enter a valid (.+)\.$/,
          (m) => t("messagePatterns.enterValidField", { field: m[1] }),
        ],
        [
          /^LOCKED · (.+)$/,
          (m) => t("messagePatterns.lockedAt", { value: m[1] }),
        ],
        [
          /^Resource booked · (.+)$/,
          (m) => t("messagePatterns.resourceBooked", { amount: m[1] }),
        ],
        [
          /^Submission (.+) not found\.$/,
          (m) => t("messagePatterns.submissionNotFound", { id: m[1] }),
        ],
        [
          /^Export lot (.+) not found\.$/,
          (m) => t("messagePatterns.lotNotFound", { id: m[1] }),
        ],
        [
          /^No export lot found for QR code "(.+)"\.$/,
          (m) => t("messagePatterns.qrNotFound", { code: m[1] }),
        ],
      ];

      for (const [regex, formatter] of patterns) {
        const match = trimmed.match(regex);
        if (match) return formatter(match);
      }

      return msg;
    },
    [lang, t]
  );

  const contextValue = useMemo(
    () => ({
      lang,
      locale: locales[lang] || "en-GB",
      setLang: changeLanguage,
      t,
      translateCrop,
      translateDistrict,
      translateHub,
      translateStatus,
      translateChannel,
      translateResourceType,
      translateUnit,
      translateMessage,
    }),
    [
      lang,
      changeLanguage,
      t,
      translateCrop,
      translateDistrict,
      translateHub,
      translateStatus,
      translateChannel,
      translateResourceType,
      translateUnit,
      translateMessage,
    ]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

// Access language settings from any component
export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used within LanguageProvider"
    );
  }

  return context;
}
