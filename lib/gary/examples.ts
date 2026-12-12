// Hand-written Gary examples for the tour. Every one runs in the browser
// sandbox (lib/gary/interp) — scripts/test-gary.ts asserts their outputs.

export interface GaryExample {
  file: string;
  title: string;
  blurb: string;
  code: string;
}

export const EXAMPLES: GaryExample[] = [
  {
    file: "01_hello.gary",
    title: "hello",
    blurb: "Script mode — top-level statements just run. No main function, no imports, no boilerplate. f-strings and auto-string `+` included.",
    code: `# Script mode: top-level statements run directly (no main needed).
print "Hello from Gary!";

name = "World";
print f"Hello, {name}!";

# \`+\` auto-converts to string when either side is a str
print "Answer: " + 42;`,
  },
  {
    file: "02_variables.gary",
    title: "variables",
    blurb: "Mutable by default, typed by inference. Explicit types when you want them, Gary's integer-division rules, and imut / remut.",
    code: `# Variables are mutable by default and typed by inference.
count = 10;
count = count + 5;
print count;

# Optional explicit types
ratio: float = 2.5;
small: i32 = 7;
byte: u8 = 255;
flag: bool = true;
print f"{ratio} {small} {byte} {flag}";

# Int is promoted to float in mixed arithmetic
print ratio * 2;
print 7 / 2;       # integer division
print 7 % 2;
print 7.0 / 2;     # float division

# \`imut\` = immutable. \`remut\` shadows it with a mutable copy.
imut limit = 100;
print limit;
remut limit = limit + 1;
limit = limit + 1;
print limit;`,
  },
  {
    file: "03_control_flow.gary",
    title: "control flow",
    blurb: "Blocks open with ':' and close with 'end:'. Python-flavored elif, ranges with .. and ..=, and stop/skip loop control.",
    code: `# Blocks open with \`:\` and close with \`end:\`
score = 72;

if score >= 90:
    print "A";
elif score >= 70:
    print "B";
else:
    print "C";
end:

# while with stop (break) and skip (continue)
n = 0;
while true:
    n = n + 1;
    if n % 2 == 0:
        skip;
    end:
    if n > 7:
        stop;
    end:
    print f"odd: {n}";
end:

# ranges: exclusive \`..\`, inclusive \`..=\`, or range()
for i in 0..3:
    print f"i = {i}";
end:
for i in 1..=3:
    print f"incl = {i}";
end:
for i in range(2):
    print f"range = {i}";
end:

# logic: \`and\` / \`or\` / \`not\` (or && || !)
if score > 50 and not (score > 80):
    print "mid-range";
end:`,
  },
  {
    file: "04_functions.gary",
    title: "functions",
    blurb: "fx defines a function: C-style typed params, default values, named arguments, optional return annotations, native recursion.",
    code: `# \`fx\` defines a function; return type is inferred or annotated.
fx square(int x) -> int:
    ret x * x;
end:

# Default parameters and named arguments
fx greet(str name, str greeting = "Hello") -> str:
    ret f"{greeting}, {name}!";
end:

# Recursion (annotate the return type)
fx fib(int n) -> int:
    if n < 2:
        ret n;
    end:
    ret fib(n - 1) + fib(n - 2);
end:

print square(7);
print greet("Gary");
print greet("Gary", greeting = "Howdy");
print greet(greeting = "Yo", name = "Ada");
print fib(20);`,
  },
  {
    file: "05_lists.gary",
    title: "lists",
    blurb: "Growable lists with bounds-checked indexing, push / append / pop, for-in loops, fixed-size arrays, and Unicode-aware len().",
    code: `nums = [5, 3, 8];
nums.push(10);
nums.append(1);
print nums;
print len(nums);
print nums[2];
nums[0] = 99;
print nums;
print nums.pop();

total = 0;
for n in nums:
    total = total + n;
end:
print f"total = {total}";

# Fixed-size array: size is part of the type
grid: [int; 3] = [1, 2, 3];
print grid.len();

# Typed lists
names: [str] = ["ann", "bob"];
for s in names:
    print s + "!" ;
end:
print len("héllo");`,
  },
];

// Playground-only extra: structs with methods, value semantics, arena blocks.
export const STRUCT_EXAMPLE: GaryExample = {
  file: "06_structs.gary",
  title: "structs",
  blurb: "structs with typed fields and fx methods that take explicit self. Assignments are Copy-on-Write: mutating a copy never touches the original.",
  code: `struct Player:
    imut str name;
    int hp = 100;

    fx hit(self, int dmg):
        self.hp = self.hp - dmg;
    end:

    fx status(self) -> str:
        ret f"{self.name} ({self.hp} HP)";
    end:
end:

p = Player("Gary");
copy = p;              # value semantics: a real copy
copy.hit(30);          # does NOT mutate \`p\`
print p.status();
print copy.status();

# Scoped arena block: temporaries bulk-reclaimed on \`end:\`
arena:
    print f"copy has {copy.hp} HP";
end:`,
};
