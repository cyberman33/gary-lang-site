// Friendly mini-projects shown in the hero demo, path cards, and playground.
// Every recipe runs in the browser sandbox — scripts/test-gary.ts asserts outputs.

export interface GaryRecipe {
  id: string;
  chip: string;
  title: string;
  blurb: string;
  resultNote: string;
  code: string;
}

export const RECIPES: GaryRecipe[] = [
  {
    id: "hello",
    chip: "Say hello",
    title: "Say hello in three lines",
    blurb:
      "No setup, no ceremony — a line of text in quotes is a complete instruction. f-strings drop values straight into a sentence.",
    resultNote: "A few plain lines, and the computer answered immediately.",
    code: `print "Hello, new friend!";
name = "Gary";
print f"Welcome to coding, {name}!";
print "You just ran real code.";`,
  },
  {
    id: "dice",
    chip: "Roll dice",
    title: "Roll two dice",
    blurb:
      "Random numbers are built in. Change the seed or the range, press Run again, and get a brand-new roll.",
    resultNote: "The computer picked random numbers and did the maths for you.",
    code: `import rand;

rand.seed(7);
first = rand.int(1, 6);
second = rand.int(1, 6);
print f"First die: {first}";
print f"Second die: {second}";
print f"Total: {first + second}";`,
  },
  {
    id: "hero",
    chip: "Make a hero",
    title: "Create a game character",
    blurb:
      "A struct is a little bundle of data with actions. Here a hero keeps its own health and powers up when asked.",
    resultNote: "You made a character, changed its state, and printed the result.",
    code: `struct Hero:
    str name;
    int hp = 100;

    fx boost(self, int amount):
        self.hp = self.hp + amount;
        print f"Power up! {self.name} now has {self.hp} HP.";
    end:
end:

hero = Hero("Pixel");
hero.boost(20);
hero.boost(30);`,
  },
  {
    id: "countdown",
    chip: "Count down",
    title: "Launch a rocket countdown",
    blurb:
      "Loops repeat a block of code. This one counts down from 5, changing the number each time round.",
    resultNote: "One small loop repeated until the countdown hit zero.",
    code: `n = 5;
while n > 0:
    print f"{n}...";
    n = n - 1;
end:
print "Lift off!";`,
  },
  {
    id: "pyramid",
    chip: "Draw a pattern",
    title: "Draw a star pyramid",
    blurb:
      "Nest one loop inside another to build a pattern line by line — using nothing but text.",
    resultNote: "Loops inside loops built the picture one row at a time.",
    code: `rows = 5;
i = 1;
while i <= rows:
    line = "";
    j = 0;
    while j < i:
        line = line + "*";
        j = j + 1;
    end:
    print line;
    i = i + 1;
end:`,
  },
  {
    id: "tip",
    chip: "Split a bill",
    title: "Build a tip calculator",
    blurb:
      "Numbers, maths and f-strings make a handy little tool. Change the bill, the tip or the number of people and press Run.",
    resultNote: "Arithmetic and formatting turned three numbers into a useful answer.",
    code: `bill: float = 48.0;
people = 4;
tip_percent = 15;

tip = bill * tip_percent / 100.0;
total = bill + tip;
print f"Bill: \${bill}";
print f"Tip: \${tip}";
print f"Total: \${total}";
print f"Each person pays: \${total / people}";`,
  },
];

export const HERO_RECIPE_IDS = ["hello", "dice", "hero"] as const;
export const PLAYGROUND_RECIPE_IDS = [
  "hello",
  "dice",
  "hero",
  "countdown",
  "pyramid",
  "tip",
] as const;
export const PATH_RECIPE_IDS = {
  learn: "hello",
  game: "hero",
  tool: "tip",
} as const;

export function getRecipe(id: string): GaryRecipe {
  return RECIPES.find((r) => r.id === id) ?? RECIPES[0];
}
