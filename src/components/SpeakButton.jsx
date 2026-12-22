
import { useSpeech } from "./useSpeech";

export default function SpeakButton({ text }) {
  const { speak, isSupported } = useSpeech();

  if (!isSupported) return null;

  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className="p-2 rounded-full hover:bg-gray-200
                 dark:hover:bg-gray-700 transition"
      title="Послушать произношение"
    >
      🔊
    </button>
  );
}
