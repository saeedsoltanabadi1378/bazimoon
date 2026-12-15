import assert from "node:assert/strict";
import test from "node:test";
import { CLASSIC, LETTERS, preferredWay, startsWithLetter } from "../src/games/esmfamil/logic.ts";
import { isKnownWord, scoreSolo } from "../src/games/esmfamil/words/index.ts";
import { enWords } from "../src/games/esmfamil/words/en.ts";
import { faWords } from "../src/games/esmfamil/words/fa.ts";

for (const [language, words, examples] of [
  ["fa", faWords, "آمل بابل پاوه تفت جهرم چالوس حلب خوی دماوند رشت زاهدان ساری شیراز عسلویه فسا قم کرج گرگان لار مشهد نیشابور ورامین همدان یزد"],
  ["en", enWords, "Athens Berlin Cairo Dubai Edinburgh Frankfurt Geneva Hamburg Istanbul Jakarta Kyoto London Madrid Naples Oslo Paris Rome Sydney Tokyo Vienna Warsaw York"],
]) {
  test(language + " covers every playable letter across categories", () => {
    const cities = examples.split(" ");
    assert.equal(cities.length, LETTERS[language].length);
    for (const [i, letter] of LETTERS[language].entries()) {
      assert.ok(startsWithLetter(cities[i], letter) && isKnownWord(language, "city", cities[i]), cities[i]);
      for (const category of CLASSIC) {
        assert.ok(words[category].split("|").some((w) => startsWithLetter(w, letter)), category + " " + letter);
      }
    }
  });
}

test("unknown words earn five without inflating the time bonus or verified count", () => {
  const result = scoreSolo("fa", "ع", ["علی", "عناشناس", "عسلویه", "", "گربه", "عسل", "عينك", "عنابی"], 6100);
  assert.deepEqual(result.checks, ["ok", "unchecked", "ok", "empty", "wrong", "ok", "ok", "ok"]);
  assert.equal(result.points, 57);
  assert.equal(result.dailyScore, 52);
  assert.equal(result.correct, 5);
  assert.equal(result.bonus, 2);
  assert.equal(scoreSolo("en", "A", ["azzz", "Bob", "A"], 0).points, 5);
});

test("first visit defaults to solo unless there is online history", () => {
  assert.equal(preferredWay(false), "solo");
  assert.equal(preferredWay(true), "online");
});

test("eight unchecked answers keep local credit but earn no daily points or speed bonus", () => {
  const round = scoreSolo("en", "A", Array(8).fill("azzzz"), 60000);
  assert.equal(round.unchecked, 8);
  assert.equal(round.points, 60);
  assert.equal(round.dailyScore, 0);
});
