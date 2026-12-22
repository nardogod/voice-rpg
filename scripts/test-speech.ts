import { speechErrorDiagnostic } from "../src/speech.ts";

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

if (failed > 0) {
  console.error(`\n${failed} speech diagnostic test(s) failed`);
  process.exit(1);
}

console.log(`\nAll ${cases.length} speech diagnostic tests passed`);
