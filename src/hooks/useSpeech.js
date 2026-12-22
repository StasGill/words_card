
import { useCallback, useEffect, useState } from "react";

export function useSpeech() {
  const [voices, setVoices] = useState([]);
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;

    setIsSupported(true);

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();

      setVoices(
        availableVoices.filter((voice) =>
          voice.lang.toLowerCase().startsWith("pl")
        )
      );
    };

    loadVoices();

    window.speechSynthesis.addEventListener(
      "voiceschanged",
      loadVoices
    );

    return () => {
      window.speechSynthesis.removeEventListener(
        "voiceschanged",
        loadVoices
      );
    };
  }, []);

  const speak = useCallback(
    (text, options = {}) => {
      if (!isSupported || !text) return;

      const {
        rate = 0.85,
        voiceName = null
      } = options;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      utterance.lang = "pl-PL";
      utterance.rate = rate;
      utterance.pitch = 1;

      const selectedVoice = voices.find(
        (voice) => voice.name === voiceName
      );

      const polishVoice =
        selectedVoice ||
        voices.find((voice) => voice.lang === "pl-PL") ||
        voices[0];

      if (polishVoice) {
        utterance.voice = polishVoice;
      }

      window.speechSynthesis.speak(utterance);
    },
    [voices, isSupported]
  );

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
  }, []);

  return {
    speak,
    stop,
    voices,
    isSupported
  };
}
