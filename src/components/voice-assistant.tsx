import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, RotateCcw, Send, Square, Volume2, X } from "lucide-react";
import { Button } from "./ui/button";
import { field } from "./market-ui";
import {
  getVoiceService,
  parseVoiceChoice,
  voiceMenus,
  type VoiceService,
} from "../lib/voice-menu";
import type { Role } from "../lib/market";
import farmerChatIcon from "../assets/farmer-chat-icon.png.asset.json";

type Stage = "menu" | "district" | "id" | "done";
type VoiceResultEvent = {
  results: { [index: number]: { [index: number]: { transcript: string } } };
};
type VoiceRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: VoiceResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type VoiceRecognitionConstructor = new () => VoiceRecognition;
type SpeechWindow = Window &
  typeof globalThis & {
    SpeechRecognition?: VoiceRecognitionConstructor;
    webkitSpeechRecognition?: VoiceRecognitionConstructor;
  };

const roleNames: Record<Role, string> = { farmer: "কৃষক", buyer: "ক্রেতা", driver: "ড্রাইভার" };
const bengaliNumbers = ["", "১", "২", "৩", "৪", "৫"];

function FarmerAvatar({ large = false }: { large?: boolean }) {
  return (
    <img
      src={farmerChatIcon.url}
      alt=""
      className={`${large ? "size-full" : "size-12"} shrink-0 rounded-full object-contain`}
      aria-hidden="true"
    />
  );
}

export function VoiceAssistant({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<Stage>("menu");
  const [selected, setSelected] = useState<VoiceService | null>(null);
  const [district, setDistrict] = useState("");
  const [accountId, setAccountId] = useState("");
  const [answer, setAnswer] = useState("");
  const [transcript, setTranscript] = useState("");
  const [message, setMessage] = useState("যে সেবাটি চান, সেই নম্বরটি বলুন বা নিচে চাপুন।");
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const recognitionRef = useRef<VoiceRecognition | null>(null);
  const options = voiceMenus[role];
  const greeting = `নমস্কার! আমি বিপণির সহচরী। ${roleNames[role]} হিসেবে আপনাকে স্বাগতম। যে সেবাটি চান, সেই নম্বরটি বলুন বা চাপুন।`;

  useEffect(() => {
    const speechWindow = window as SpeechWindow;
    setVoiceSupported(
      Boolean(speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition),
    );
    return () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "bn-BD";
    utterance.rate = 0.92;
    utterance.pitch = 1.05;
    const banglaVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith("bn"));
    if (banglaVoice) utterance.voice = banglaVoice;
    window.speechSynthesis.speak(utterance);
  }

  function openAssistant() {
    setOpen(true);
    speak(`${greeting} ${options.map((option) => option.spoken).join("। ")}।`);
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  function reset(speakMenu = true) {
    stopListening();
    setStage("menu");
    setSelected(null);
    setDistrict("");
    setAccountId("");
    setAnswer("");
    setTranscript("");
    setError("");
    const text = "যে সেবাটি চান, সেই নম্বরটি বলুন বা নিচে চাপুন।";
    setMessage(text);
    if (speakMenu) speak(`${text} ${options.map((option) => option.spoken).join("। ")}।`);
  }

  function choose(choice: number) {
    const service = getVoiceService(role, choice);
    if (!service) {
      const text = "দুঃখিত, নম্বরটি বুঝতে পারিনি। এক, দুই, তিন, চার বা পাঁচ বলুন।";
      setError(text);
      setMessage(text);
      speak(text);
      return;
    }
    stopListening();
    setSelected(service);
    setAnswer("");
    setError("");
    if (service.needsDistrict) {
      setStage("district");
      setMessage(`${service.label} বেছে নিয়েছেন। আপনার জেলা বলুন।`);
      speak(`${service.label} বেছে নিয়েছেন। আপনার জেলা বলুন।`);
      return;
    }
    setStage("done");
    const text = `আপনি ${service.label} বেছে নিয়েছেন। এটি এখন একটি ডেমো। এই সেবার বিস্তারিত উত্তর পরে যুক্ত হবে।`;
    setMessage(text);
    speak(text);
  }

  function submitAnswer(value: string) {
    const clean = value.trim();
    if (!clean || !selected) return;
    stopListening();
    setAnswer("");
    setError("");
    if (stage === "district") {
      setDistrict(clean);
      if (selected.needsId) {
        setStage("id");
        const text = "ধন্যবাদ। এখন আপনার আইডি বলুন।";
        setMessage(text);
        speak(text);
      } else {
        setStage("done");
        const text = `ধন্যবাদ। আপনার জেলা ${clean} নোট করা হয়েছে। ${selected.label} সেবাটি পরবর্তী ধাপে চালু হবে।`;
        setMessage(text);
        speak(text);
      }
      return;
    }
    if (stage === "id") {
      setAccountId(clean);
      setStage("done");
      const text = `ধন্যবাদ। জেলা ${district}, আইডি ${clean} নোট করা হয়েছে। ড্রাইভারের অবস্থান দেখার সেবাটি পরবর্তী ধাপে চালু হবে।`;
      setMessage(text);
      speak(text);
    }
  }

  function handleTranscript(text: string) {
    setTranscript(text);
    if (stage === "menu") {
      const choice = parseVoiceChoice(text);
      if (choice === null) {
        const reply = "দুঃখিত, নম্বরটি বুঝতে পারিনি। এক থেকে পাঁচ-এর মধ্যে একটি নম্বর বলুন।";
        setError(reply);
        setMessage(reply);
        speak(reply);
      } else choose(choice);
    } else if (stage === "district" || stage === "id") submitAnswer(text);
  }

  function startListening() {
    if (listening) {
      stopListening();
      return;
    }
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError("এই ব্রাউজারে কণ্ঠস্বর শনাক্ত করা যায় না। নিচের নম্বর বা লেখার ঘর ব্যবহার করুন।");
      return;
    }
    window.speechSynthesis?.cancel();
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = "bn-BD";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript;
      if (text) handleTranscript(text);
    };
    recognition.onerror = () => {
      setListening(false);
      setError("আপনার কথা শুনতে সমস্যা হয়েছে। আবার চেষ্টা করুন বা নিচের নম্বর ব্যবহার করুন।");
    };
    recognition.onend = () => setListening(false);
    setError("");
    setTranscript("");
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("মাইক্রোফোন চালু করা যায়নি। অনুমতি দিয়ে আবার চেষ্টা করুন।");
    }
  }

  function answerForm(event: FormEvent) {
    event.preventDefault();
    submitAnswer(answer);
  }

  if (!open)
    return (
      <Button
        variant="outline"
        className="fixed bottom-4 right-4 z-40 size-28 overflow-hidden rounded-full bg-card p-0 shadow-lg sm:size-32"
        onClick={openAssistant}
        aria-label="সহচরী বার্তালাপ খুলুন"
        title="সহচরী বার্তালাপ"
      >
        <FarmerAvatar large />
      </Button>
    );

  return (
    <section
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-h-[90vh] max-w-md flex-col overflow-hidden rounded-xl border bg-card shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-96"
      aria-label="সহচরী বার্তালাপ"
    >
      <header className="flex items-center gap-3 border-b bg-secondary/50 p-4">
        <FarmerAvatar />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-semibold">সহচরী বার্তালাপ</h2>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Volume2 className="size-3.5" />
            বাংলায় বলুন · {roleNames[role]} সেবা
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="সহচরী বার্তালাপ বন্ধ করুন"
          onClick={() => {
            stopListening();
            window.speechSynthesis?.cancel();
            setOpen(false);
          }}
        >
          <X />
        </Button>
      </header>
      <div className="space-y-4 overflow-y-auto p-4">
        <div className="rounded-lg bg-muted p-3 text-sm leading-relaxed" aria-live="polite">
          {message}
        </div>
        {stage === "menu" && (
          <div className="space-y-2">
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => choose(option.id)}
                className="flex w-full items-center gap-3 rounded-lg border bg-background p-3 text-left text-sm transition-colors hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
                  {bengaliNumbers[option.id]}
                </span>
                <span className="flex-1">{option.label}</span>
                <Mic className="size-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}
        {(stage === "district" || stage === "id") && (
          <form onSubmit={answerForm} className="space-y-2">
            <label className="block text-xs font-medium">
              {stage === "district" ? "আপনার জেলা" : "আপনার আইডি"}
            </label>
            <div className="flex gap-2">
              <input
                autoFocus
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                aria-label={stage === "district" ? "আপনার জেলা" : "আপনার আইডি"}
                placeholder={stage === "district" ? "যেমন: বগুড়া" : "যেমন: F001"}
                className={field}
              />
              <Button type="submit" size="icon" aria-label="উত্তর পাঠান">
                <Send />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              বলতে মাইক্রোফোনে চাপুন, অথবা লিখে পাঠান।
            </p>
          </form>
        )}
        {stage === "done" && (
          <Button variant="outline" className="w-full" onClick={() => reset()}>
            <RotateCcw />
            আবার সেবা বেছে নিন
          </Button>
        )}
        {transcript && (
          <p className="rounded bg-secondary/50 p-2 text-xs text-secondary-foreground">
            <b>আপনি বলেছেন:</b> {transcript}
          </p>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        {accountId && stage === "done" && (
          <p className="text-xs text-muted-foreground">
            জেলা: {district} · আইডি: {accountId}
          </p>
        )}
      </div>
      <footer className="border-t p-4">
        <Button
          variant={listening ? "destructive" : "default"}
          className="w-full"
          onClick={startListening}
          disabled={!voiceSupported || stage === "done"}
        >
          {listening ? <Square /> : <Mic />}
          {listening
            ? "শুনছি… থামাতে চাপুন"
            : voiceSupported
              ? "বলতে মাইক্রোফোনে চাপুন"
              : "কণ্ঠস্বর এই ব্রাউজারে নেই"}
        </Button>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          ডেমো সহচরী · নম্বর বলুন বা চাপুন · কোনো তথ্য সংরক্ষণ হয় না
        </p>
      </footer>
    </section>
  );
}
