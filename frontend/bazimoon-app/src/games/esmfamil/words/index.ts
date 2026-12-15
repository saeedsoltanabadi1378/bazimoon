import type { Language } from "../../../i18n/LanguageContext";
import { CLASSIC, normalize, startsWithLetter } from "../logic.ts";
import { enWords } from "./en.ts";
import { faWords } from "./fa.ts";

const sets = new Map<string, Set<string>>();

/** Spaces and ZWNJ are optional when matching ("ته دیگ" = "ته‌دیگ" = "تهدیگ"). */
const key = (text: string) => normalize(text).replace(/ /g, "");

function wordSet(language: Language, category: string) {
  const id = `${language}:${category}`;
  let set = sets.get(id);
  if (!set) {
    const raw = (language === "fa" ? faWords : enWords)[category] ?? "";
    set = new Set(raw.split("|").filter(Boolean).map(key));
    sets.set(id, set);
  }
  return set;
}

/** Whether solo accepts the answer: it is on Bazimoon's list for that category and language. */
export function isKnownWord(language: Language, category: string, answer: string) {
  return wordSet(language, category).has(key(answer));
}

export function scoreSolo(language: Language, letter: string, answers: string[], msLeft: number) {
  const checks = CLASSIC.map((category, i) => {
    const answer = answers[i]?.trim();
    if (!answer) return "empty";
    if (!startsWithLetter(answer, letter)) return "wrong";
    return isKnownWord(language, category, answer) ? "ok" : "unchecked";
  });
  const correct = checks.filter((c) => c === "ok").length;
  const unchecked = checks.filter((c) => c === "unchecked").length;
  const bonus = Math.floor(Math.max(0, msLeft) / 3000);
  const dailyScore = correct ? correct * 10 + bonus : 0;
  return { checks, correct, unchecked, bonus, dailyScore, points: correct * 10 + unchecked * 5 + bonus };
}
