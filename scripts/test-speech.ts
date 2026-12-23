import {
  buildContinuousTranscript,
  collectTranscript,
  createContinuousSpeechCursor,
  createSpeechTurn,
  speechErrorDiagnostic,
} from "../src/game/voice/speech.ts";

const cases: { error: string; lang: "pt" | "en"; code: string; includes: string }[] = [
  { error: "not-allowed", lang: "pt", code: "not-allowed", includes: "Permissão do microfone negada" },
  { error: "service-not-allowed", lang: "en", code: "service-not-allowed", includes: "blocked" },
  { error: "no-speech", lang: "pt", code: "no-speech", includes: "Nenhuma fala detectada" },
  { error: "audio-capture", lang: "en", code: "audio-capture", includes: "Could not capture" },
];

let failed = 0;
for (const testCase of cases) {
  const result = speechErrorDiagnostic(testCase.error, testCase.lang);
  const ok = result.code === testCase.code && result.reason.includes(testCase.includes);
  if (ok) {
    console.log(`PASS  ${testCase.error} (${testCase.lang})`);
  } else {
    failed += 1;
    console.error(`FAIL  ${testCase.error} (${testCase.lang})`);
    console.error("      got:", JSON.stringify(result));
  }
}

const iosInterim = collectTranscript({
  resultIndex: 0,
  results: {
    length: 1,
    0: { isFinal: false, length: 1, 0: { transcript: "Leste." } },
  },
});
if (iosInterim.interim === "Leste." && iosInterim.finalText === "") {
  console.log("PASS  collectTranscript keeps iOS interim-only result");
} else {
  failed += 1;
  console.error("FAIL  collectTranscript keeps iOS interim-only result");
  console.error("      got:", JSON.stringify(iosInterim));
}

const joinedPieces = collectTranscript({
  resultIndex: 0,
  results: {
    length: 2,
    0: { isFinal: true, length: 1, 0: { transcript: "opção" } },
    1: { isFinal: true, length: 1, 0: { transcript: "três" } },
  },
});
if (joinedPieces.finalText === "opção três") {
  console.log("PASS  collectTranscript joins multiple pieces with spaces");
} else {
  failed += 1;
  console.error("FAIL  collectTranscript joins multiple pieces with spaces");
  console.error("      got:", JSON.stringify(joinedPieces));
}

const turn = createSpeechTurn();
turn.note("três");
const first = turn.take();
const second = turn.take();
if (first === "três" && second === null) {
  console.log("PASS  createSpeechTurn dispatch from onresult does not double-fire on onend");
} else {
  failed += 1;
  console.error("FAIL  createSpeechTurn dispatch from onresult does not double-fire on onend");
  console.error("      got:", JSON.stringify({ first, second }));
}

const cursor = createContinuousSpeechCursor();
const growing = ["três", "três três", "três três atacar"];
const growingExpected = ["três", "três", "atacar"];
let growingOk = true;
for (let i = 0; i < growing.length; i++) {
  const tail = cursor.observe(growing[i]);
  if (tail !== growingExpected[i]) {
    growingOk = false;
    console.error("FAIL  growing single-result transcript");
    console.error("      got:", JSON.stringify({ full: growing[i], tail, expected: growingExpected[i] }));
    break;
  }
  cursor.consume(growing[i]);
}
if (growingOk) {
  console.log("PASS  continuous cursor consumes only the new tail of a growing transcript");
} else {
  failed += 1;
}

const multiCursor = createContinuousSpeechCursor();
const firstEvent = buildContinuousTranscript({
  resultIndex: 0,
  results: {
    length: 1,
    0: { isFinal: true, length: 1, 0: { transcript: "três" } },
  },
});
const firstTail = multiCursor.observe(firstEvent.full);
multiCursor.consume(firstEvent.full);
const secondEvent = buildContinuousTranscript({
  resultIndex: 1,
  results: {
    length: 2,
    0: { isFinal: true, length: 1, 0: { transcript: "três" } },
    1: { isFinal: false, length: 1, 0: { transcript: "opção 2" } },
  },
});
const secondTail = multiCursor.observe(secondEvent.full);
if (firstTail === "três" && secondEvent.full === "três opção 2" && secondTail === "opção 2") {
  console.log("PASS  continuous cursor reads only the new multi-entry result");
} else {
  failed += 1;
  console.error("FAIL  continuous cursor reads only the new multi-entry result");
  console.error("      got:", JSON.stringify({ firstTail, full: secondEvent.full, secondTail }));
}

const rewriteCursor = createContinuousSpeechCursor();
const rewriteFirst = rewriteCursor.observe("Três");
rewriteCursor.consume("Três");
const rewriteTail = rewriteCursor.observe("Três, dois");
if (rewriteFirst === "Três" && rewriteTail === "dois") {
  console.log("PASS  continuous cursor ignores iOS recapitalization and punctuation rewrites");
} else {
  failed += 1;
  console.error("FAIL  continuous cursor ignores iOS recapitalization and punctuation rewrites");
  console.error("      got:", JSON.stringify({ rewriteFirst, rewriteTail }));
}

const resetCursor = createContinuousSpeechCursor();
resetCursor.observe("três três atacar");
resetCursor.consume("três três atacar");
const resetTail = resetCursor.observe("3");
const resetAgain = resetCursor.observe("3");
if (resetTail === "3" && resetAgain === "3") {
  console.log("PASS  continuous cursor recovers from a shorter iOS transcript reset");
} else {
  failed += 1;
  console.error("FAIL  continuous cursor recovers from a shorter iOS transcript reset");
  console.error("      got:", JSON.stringify({ resetTail, resetAgain }));
}

if (failed > 0) {
  console.error(`\n${failed} speech diagnostic test(s) failed`);
  process.exit(1);
}

console.log(`\nAll ${cases.length + 7} speech diagnostic tests passed`);
