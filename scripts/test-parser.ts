import { createInitialState } from "../src/game/helpers.ts";
import { parseCommand, type ParseContext } from "../src/game/parser.ts";
import type { ParsedCommand } from "../src/game/types.ts";

const sorcerer = createInitialState("sorcerer", true, "pt");

const ctx: ParseContext = {
  lang: "pt",
  vocation: "sorcerer",
  inventory: sorcerer.player.inventory,
};

interface Case {
  input: string;
  expect: (cmd: ParsedCommand | null) => boolean;
  describe: string;
}

function isMove(cmd: ParsedCommand | null, dir: string, steps: number): boolean {
  return cmd?.type === "move" && cmd.dir === dir && cmd.steps === steps;
}

const cases: Case[] = [
  {
    input: "leste",
    describe: 'move east 1',
    expect: (cmd) => isMove(cmd, "east", 1),
  },
  {
    input: "sul",
    describe: "move south 1",
    expect: (cmd) => isMove(cmd, "south", 1),
  },
  {
    input: "10 passos à esquerda",
    describe: "move west 10",
    expect: (cmd) => isMove(cmd, "west", 10),
  },
  {
    input: "10 passos ao sul",
    describe: "move south 10",
    expect: (cmd) => isMove(cmd, "south", 10),
  },
  {
    input: "5 steps east",
    describe: "move east 5",
    expect: (cmd) => isMove(cmd, "east", 5),
  },
  {
    input: "abrir mapa",
    describe: "open world map",
    expect: (cmd) => cmd?.type === "map_open",
  },
  {
    input: "fechar mapa",
    describe: "close world map",
    expect: (cmd) => cmd?.type === "map_close",
  },
  {
    input: "bola de fogo",
    describe: "cast fireball",
    expect: (cmd) => cmd?.type === "spell" && cmd.spell.id === "fireball",
  },
  {
    input: "atacar com Espada Vorpal",
    describe: "named attack with unowned Vorpal Sword",
    expect: (cmd) =>
      cmd?.type === "attack" &&
      typeof cmd.namedItem === "string" &&
      /espada vorpal/i.test(cmd.namedItem),
  },
];

let failed = 0;
for (const testCase of cases) {
  const result = parseCommand(testCase.input, ctx);
  const ok = testCase.expect(result);
  if (ok) {
    console.log(`PASS  "${testCase.input}" -> ${testCase.describe}`);
  } else {
    failed += 1;
    console.error(`FAIL  "${testCase.input}" -> ${testCase.describe}`);
    console.error("      got:", JSON.stringify(result));
  }
}

if (failed > 0) {
  console.error(`\n${failed} parser test(s) failed`);
  process.exit(1);
}

console.log(`\nAll ${cases.length} parser tests passed`);
