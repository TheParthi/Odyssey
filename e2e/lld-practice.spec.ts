import { expect, test, type Page } from "@playwright/test";
import { activate } from "./actions.js";

/**
 * "Write your own design" on an LLD problem page (lld-01, Vending Machine), in a real browser.
 *
 * DESIGN is a copy of C's JavaScript reference (packages/engine-lld/src/bank/js/l01-vending-machine.js)
 * and CPP_DESIGN of the C++ reference (bank/cpp/l01-vending-machine/ref/simulation.cpp), so the
 * expected verdict is "all pass" because the engine's conformance tests prove those pass. BROKEN
 * adds 1 to every balance line, so the first "insert" step must differ.
 */
const DESIGN = "// Vending Machine (lld-01): the reference design in plain JavaScript.\n// Coins are in cents. The machine's behaviour depends on its state (idle / has money).\n\nconst COINS = new Set([5, 10, 25, 100]);\n\nclass Slot {\n  constructor(name, price, qty) {\n    this.name = name;\n    this.price = price;\n    this.qty = qty;\n  }\n}\n\nclass Inventory {\n  constructor() {\n    this.slots = new Map();\n  }\n  stock(code, name, price, qty) {\n    if (price <= 0 || qty < 0) throw new Error(`Invalid stock for ${code}: price must be positive and quantity not negative`);\n    this.slots.set(code, new Slot(name, price, qty));\n  }\n  find(code) {\n    const slot = this.slots.get(code);\n    if (slot === undefined) throw new Error(`Unknown product code ${code}`);\n    return slot;\n  }\n}\n\nclass IdleState {\n  insert(m, coin) {\n    m.balance += coin;\n    m.state = HAS_MONEY;\n    return `balance ${m.balance}`;\n  }\n  select() {\n    return 'refused: insert money first';\n  }\n  cancel() {\n    return 'nothing to return';\n  }\n}\n\nclass HasMoneyState {\n  insert(m, coin) {\n    m.balance += coin;\n    return `balance ${m.balance}`;\n  }\n  select(m, code) {\n    const slot = m.inventory.find(code);\n    if (slot.qty === 0) return `refused: ${slot.name} sold out`;\n    if (m.balance < slot.price) return `refused: need ${slot.price - m.balance} more`;\n    slot.qty -= 1;\n    const change = m.balance - slot.price;\n    m.balance = 0;\n    m.state = IDLE;\n    return `dispensed ${slot.name}, change ${change}`;\n  }\n  cancel(m) {\n    const back = m.balance;\n    m.balance = 0;\n    m.state = IDLE;\n    return `returned ${back}`;\n  }\n}\n\nconst IDLE = new IdleState();\nconst HAS_MONEY = new HasMoneyState();\n\nclass VendingMachine {\n  constructor() {\n    this.state = IDLE;\n    this.balance = 0;\n    this.inventory = new Inventory();\n  }\n  insert(coin) {\n    if (!COINS.has(coin)) throw new Error(`Coin ${coin} not accepted`);\n    return this.state.insert(this, coin);\n  }\n  select(code) {\n    return this.state.select(this, code);\n  }\n  cancel() {\n    return this.state.cancel(this);\n  }\n}\n\nfunction simulate(script) {\n  const m = new VendingMachine();\n  return script.map((o) => {\n    switch (o.op) {\n      case 'stock':\n        m.inventory.stock(o.code, o.name, o.price, o.qty);\n        return `stocked ${o.code}`;\n      case 'insert':\n        return m.insert(o.coin);\n      case 'select':\n        return m.select(o.code);\n      case 'cancel':\n        return m.cancel();\n      default:\n        throw new Error(`Unknown operation ${o.op}`);\n    }\n  });\n}\n";
const CPP_DESIGN = "// Vending Machine (lld-01): the reference design in C++.\n// The machine's behaviour depends on its state (idle / has money).\n#include <map>\n#include <string>\n#include <vector>\n\n#include \"odyssey.hpp\"\n\nstruct Slot {\n  std::string name;\n  long long price;\n  long long qty;\n};\n\nclass Inventory {\n public:\n  void stock(const std::string& code, const std::string& name, long long price, long long qty) {\n    if (price <= 0 || qty < 0) odyssey::refuse(\"Invalid stock for \" + code + \": price must be positive and quantity not negative\");\n    slots[code] = Slot{name, price, qty};\n  }\n  Slot& find(const std::string& code) {\n    auto it = slots.find(code);\n    if (it == slots.end()) odyssey::refuse(\"Unknown product code \" + code);\n    return it->second;\n  }\n\n private:\n  std::map<std::string, Slot> slots;\n};\n\nclass VendingMachine;\n\nclass MachineState {\n public:\n  virtual ~MachineState() = default;\n  virtual std::string insert(VendingMachine& m, long long coin) = 0;\n  virtual std::string select(VendingMachine& m, const std::string& code) = 0;\n  virtual std::string cancel(VendingMachine& m) = 0;\n};\n\nclass IdleState : public MachineState {\n public:\n  std::string insert(VendingMachine& m, long long coin) override;\n  std::string select(VendingMachine&, const std::string&) override { return \"refused: insert money first\"; }\n  std::string cancel(VendingMachine&) override { return \"nothing to return\"; }\n};\n\nclass HasMoneyState : public MachineState {\n public:\n  std::string insert(VendingMachine& m, long long coin) override;\n  std::string select(VendingMachine& m, const std::string& code) override;\n  std::string cancel(VendingMachine& m) override;\n};\n\nIdleState IDLE;\nHasMoneyState HAS_MONEY;\n\nclass VendingMachine {\n public:\n  MachineState* state = &IDLE;\n  long long balance = 0;\n  Inventory inventory;\n  std::string insert(long long coin) {\n    if (coin != 5 && coin != 10 && coin != 25 && coin != 100) odyssey::refuse(\"Coin \" + std::to_string(coin) + \" not accepted\");\n    return state->insert(*this, coin);\n  }\n  std::string select(const std::string& code) { return state->select(*this, code); }\n  std::string cancel() { return state->cancel(*this); }\n};\n\nstd::string IdleState::insert(VendingMachine& m, long long coin) {\n  m.balance += coin;\n  m.state = &HAS_MONEY;\n  return \"balance \" + std::to_string(m.balance);\n}\n\nstd::string HasMoneyState::insert(VendingMachine& m, long long coin) {\n  m.balance += coin;\n  return \"balance \" + std::to_string(m.balance);\n}\n\nstd::string HasMoneyState::select(VendingMachine& m, const std::string& code) {\n  Slot& slot = m.inventory.find(code);\n  if (slot.qty == 0) return \"refused: \" + slot.name + \" sold out\";\n  if (m.balance < slot.price) return \"refused: need \" + std::to_string(slot.price - m.balance) + \" more\";\n  slot.qty -= 1;\n  long long change = m.balance - slot.price;\n  m.balance = 0;\n  m.state = &IDLE;\n  return \"dispensed \" + slot.name + \", change \" + std::to_string(change);\n}\n\nstd::string HasMoneyState::cancel(VendingMachine& m) {\n  long long back = m.balance;\n  m.balance = 0;\n  m.state = &IDLE;\n  return \"returned \" + std::to_string(back);\n}\n\nstd::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {\n  VendingMachine m;\n  std::vector<std::string> out;\n  for (const odyssey::Op& o : script) {\n    if (o.op == \"stock\") {\n      m.inventory.stock(o.str(\"code\"), o.str(\"name\"), o.num(\"price\"), o.num(\"qty\"));\n      out.push_back(\"stocked \" + o.str(\"code\"));\n    } else if (o.op == \"insert\") out.push_back(m.insert(o.num(\"coin\")));\n    else if (o.op == \"select\") out.push_back(m.select(o.str(\"code\")));\n    else if (o.op == \"cancel\") out.push_back(m.cancel());\n    else odyssey::refuse(\"Unknown operation \" + o.op);\n  }\n  return out;\n}\n";
const BROKEN = DESIGN.replace("return `balance ${m.balance}`;", "return `balance ${m.balance + 1}`;");

/*
 * Since 2026-12-08 the editor is the right half of the shared problem page (on a phone: the
 * "Code" side of the Problem | Code switch); Submit is in the problem bar (the dock on a phone);
 * the verdicts are in the test panel's "Scenarios" tab and the diagram in its "Your design" tab
 * (on a phone the panel is a bottom sheet). The assertions are the same as before.
 */
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768;

async function closeSheet(page: Page) {
  if (await page.locator("dialog.psheet[open]").count()) await page.keyboard.press("Escape");
}

async function openPractice(page: Page) {
  await page.goto("/#/lld/problem-lld-01");
  await expect(page.locator(".pbar__title")).toBeVisible({ timeout: 30_000 });
  if (isPhone(page)) await activate(page.getByRole("tab", { name: "Code", exact: true }), page);
  // Since 2026-12-16 the page opens on "Your own program" (a terminal); these tests are about the checked one.
  await activate(page.getByRole("button", { name: "Auto-checked", exact: true }), page);
  await expect(page.getByRole("textbox", { name: "Your design" })).toBeVisible({ timeout: 30_000 });
}

async function fill(page: Page, code: string) {
  await closeSheet(page);
  await page.getByRole("textbox", { name: "Your design" }).fill(code);
}

async function submit(page: Page) {
  await closeSheet(page);
  await activate(page.getByRole("button", { name: "Submit", exact: true }).filter({ visible: true }).first(), page);
}

async function panelTab(page: Page, name: "Scenarios" | "Your design") {
  if (isPhone(page) && (await page.locator("dialog.psheet[open]").count()) === 0) await activate(page.getByRole("button", { name: /^Tests/ }), page);
  await activate(page.getByRole("tab", { name, exact: true }), page);
}

test.describe("LLD: write your own design", () => {
  // These tests are about the JavaScript and C++ paths; Java, the default, is tested below.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("odyssey:ide:v1:language", "javascript"));
  });

  test("a correct JavaScript design passes Submit; a broken one shows the first differing step; the diagram is drawn", async ({ page }) => {
    await openPractice(page);
    expect(BROKEN).not.toBe(DESIGN);
    await fill(page, DESIGN);
    await submit(page);
    await expect(page.locator(".lpx-report[data-passed=\"true\"]")).toContainText(/Passed all \d+ scenarios\./, { timeout: 60_000 });
    await panelTab(page, "Your design");
    await expect(page.getByRole("img", { name: /Class diagram of your code: 5 classes/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Relations between your classes as a table" })).toContainText("seen at run time");

    await panelTab(page, "Scenarios");
    await expect(page.locator(".lpx-report[data-passed=\"true\"]")).toBeVisible();
    await fill(page, BROKEN);
    await expect(page.locator(".lpx-report")).toHaveCount(0);
    await submit(page);
    const report = page.locator(".lpx-report[data-passed=\"false\"]");
    await expect(report).toContainText("The first differing step is", { timeout: 60_000 });

    // The page itself never scrolls sideways; wide content scrolls inside its own box.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("C++: the reference design compiles with the in-browser clang and passes Submit", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1280", "The C++ compile is slow; one viewport is enough to prove the path.");
    test.setTimeout(150_000);
    await openPractice(page);
    await page.getByLabel("Language", { exact: true }).selectOption("cpp");
    await expect(page.getByRole("textbox", { name: "Your design" })).toContainText("simulate(const std::vector<odyssey::Op>& script)");
    await fill(page, CPP_DESIGN);
    await submit(page);
    await expect(page.locator(".lpx-report[data-passed=\"true\"]")).toContainText(/Passed all \d+ scenarios\./, { timeout: 120_000 });
    await panelTab(page, "Your design");
    await expect(page.getByRole("img", { name: /Class diagram of your code: \d+ classes/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Relations between your classes as a table" })).toContainText("declared (simulation.cpp:");
    await expect(page.getByText("shape present").first()).toBeVisible();
  });
});

/**
 * The Java reference design (bank/java/l01-vending-machine/ref), joined into the one file the
 * editor opens with (Simulation.java): Java allows several top-level classes in a file as long as
 * only one is public, so `public` was dropped from the others and the imports moved first.
 */
const JAVA_DESIGN = "import java.util.HashMap;\nimport java.util.Map;\nimport java.util.ArrayList;\nimport java.util.List;\n\nclass HasMoneyState implements MachineState {\n  public String insert(VendingMachine m, long coin) {\n    m.balance += coin;\n    return \"balance \" + m.balance;\n  }\n\n  public String select(VendingMachine m, String code) {\n    Slot slot = m.inventory.find(code);\n    if (slot.qty == 0) return \"refused: \" + slot.name + \" sold out\";\n    if (m.balance < slot.price) return \"refused: need \" + (slot.price - m.balance) + \" more\";\n    slot.qty -= 1;\n    long change = m.balance - slot.price;\n    m.balance = 0;\n    m.state = VendingMachine.IDLE;\n    return \"dispensed \" + slot.name + \", change \" + change;\n  }\n\n  public String cancel(VendingMachine m) {\n    long back = m.balance;\n    m.balance = 0;\n    m.state = VendingMachine.IDLE;\n    return \"returned \" + back;\n  }\n}\n\nclass IdleState implements MachineState {\n  public String insert(VendingMachine m, long coin) {\n    m.balance += coin;\n    m.state = VendingMachine.HAS_MONEY;\n    return \"balance \" + m.balance;\n  }\n\n  public String select(VendingMachine m, String code) {\n    return \"refused: insert money first\";\n  }\n\n  public String cancel(VendingMachine m) {\n    return \"nothing to return\";\n  }\n}\n\n\nclass Inventory {\n  private final Map<String, Slot> slots = new HashMap<>();\n\n  public void stock(String code, String name, long price, long qty) {\n    if (price <= 0 || qty < 0) throw new IllegalArgumentException(\"Invalid stock for \" + code + \": price must be positive and quantity not negative\");\n    slots.put(code, new Slot(name, price, qty));\n  }\n\n  public Slot find(String code) {\n    Slot slot = slots.get(code);\n    if (slot == null) throw new IllegalArgumentException(\"Unknown product code \" + code);\n    return slot;\n  }\n}\n\n/** What the machine does depends on its state. */\ninterface MachineState {\n  String insert(VendingMachine m, long coin);\n  String select(VendingMachine m, String code);\n  String cancel(VendingMachine m);\n}\n\n\npublic class Simulation {\n  public static List<String> simulate(List<Op> script) {\n    VendingMachine m = new VendingMachine();\n    List<String> out = new ArrayList<>();\n    for (Op o : script) {\n      switch (o.op) {\n        case \"stock\":\n          m.inventory.stock(o.str(\"code\"), o.str(\"name\"), o.num(\"price\"), o.num(\"qty\"));\n          out.add(\"stocked \" + o.str(\"code\"));\n          break;\n        case \"insert\":\n          out.add(m.insert(o.num(\"coin\")));\n          break;\n        case \"select\":\n          out.add(m.select(o.str(\"code\")));\n          break;\n        case \"cancel\":\n          out.add(m.cancel());\n          break;\n        default:\n          throw new IllegalArgumentException(\"Unknown operation \" + o.op);\n      }\n    }\n    return out;\n  }\n}\n\nclass Slot {\n  final String name;\n  final long price;\n  long qty;\n\n  Slot(String name, long price, long qty) {\n    this.name = name;\n    this.price = price;\n    this.qty = qty;\n  }\n}\n\nclass VendingMachine {\n  static final MachineState IDLE = new IdleState();\n  static final MachineState HAS_MONEY = new HasMoneyState();\n\n  MachineState state = IDLE;\n  long balance = 0;\n  final Inventory inventory = new Inventory();\n\n  public String insert(long coin) {\n    if (coin != 5 && coin != 10 && coin != 25 && coin != 100) throw new IllegalArgumentException(\"Coin \" + coin + \" not accepted\");\n    return state.insert(this, coin);\n  }\n\n  public String select(String code) {\n    return state.select(this, code);\n  }\n\n  public String cancel() {\n    return state.cancel(this);\n  }\n}\n";

test.describe("LLD in Java (the default language)", () => {
  test("Java: opens first for a new learner; the reference design compiles with TeaVM javac and passes Submit", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1280", "One viewport is enough to prove the compiled path.");
    test.setTimeout(150_000);
    await page.goto("/#/lld/problem-lld-01");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await openPractice(page);
    await expect(page.getByLabel("Language", { exact: true })).toHaveValue("java");
    await expect(page.getByRole("textbox", { name: "Your design" })).toContainText("simulate");
    await fill(page, JAVA_DESIGN);
    await submit(page);
    await expect(page.locator(".lpx-report[data-passed=\"true\"]")).toContainText(/Passed all \d+ scenarios\./, { timeout: 120_000 });
    await expect(page.locator(".lpx-report")).toContainText("compiled by TeaVM javac in this browser");
    await panelTab(page, "Your design");
    await expect(page.getByRole("img", { name: /Class diagram of your code: \d+ classes/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Relations between your classes as a table" })).toContainText("declared (Simulation.java:");
  });
});

/** The Python reference design (bank/python/l01-vending-machine/ref/simulation.py). */
const PY_DESIGN = "# Vending Machine (lld-01): the reference design in Python.\n# Coins are in cents. The machine's behaviour depends on its state (idle / has money).\nfrom abc import ABC, abstractmethod\nfrom dataclasses import dataclass\n\nCOINS = frozenset({5, 10, 25, 100})\n\n\n@dataclass\nclass Slot:\n    name: str\n    price: int\n    qty: int\n\n\nclass Inventory:\n    def __init__(self):\n        self.slots = {}\n\n    def stock(self, code, name, price, qty):\n        if price <= 0 or qty < 0:\n            raise ValueError(f\"Invalid stock for {code}: price must be positive and quantity not negative\")\n        self.slots[code] = Slot(name, price, qty)\n\n    def find(self, code):\n        slot = self.slots.get(code)\n        if slot is None:\n            raise ValueError(f\"Unknown product code {code}\")\n        return slot\n\n\nclass MachineState(ABC):\n    @abstractmethod\n    def insert(self, m, coin): ...\n\n    @abstractmethod\n    def select(self, m, code): ...\n\n    @abstractmethod\n    def cancel(self, m): ...\n\n\nclass IdleState(MachineState):\n    def insert(self, m, coin):\n        m.balance += coin\n        m.state = HAS_MONEY\n        return f\"balance {m.balance}\"\n\n    def select(self, m, code):\n        return \"refused: insert money first\"\n\n    def cancel(self, m):\n        return \"nothing to return\"\n\n\nclass HasMoneyState(MachineState):\n    def insert(self, m, coin):\n        m.balance += coin\n        return f\"balance {m.balance}\"\n\n    def select(self, m, code):\n        slot = m.inventory.find(code)\n        if slot.qty == 0:\n            return f\"refused: {slot.name} sold out\"\n        if m.balance < slot.price:\n            return f\"refused: need {slot.price - m.balance} more\"\n        slot.qty -= 1\n        change = m.balance - slot.price\n        m.balance = 0\n        m.state = IDLE\n        return f\"dispensed {slot.name}, change {change}\"\n\n    def cancel(self, m):\n        back = m.balance\n        m.balance = 0\n        m.state = IDLE\n        return f\"returned {back}\"\n\n\nIDLE = IdleState()\nHAS_MONEY = HasMoneyState()\n\n\nclass VendingMachine:\n    def __init__(self):\n        self.state = IDLE\n        self.balance = 0\n        self.inventory = Inventory()\n\n    def insert(self, coin):\n        if coin not in COINS:\n            raise ValueError(f\"Coin {coin} not accepted\")\n        return self.state.insert(self, coin)\n\n    def select(self, code):\n        return self.state.select(self, code)\n\n    def cancel(self):\n        return self.state.cancel(self)\n\n\ndef simulate(script):\n    m = VendingMachine()\n    out = []\n    for o in script:\n        op = o[\"op\"]\n        if op == \"stock\":\n            m.inventory.stock(o[\"code\"], o[\"name\"], o[\"price\"], o[\"qty\"])\n            out.append(f\"stocked {o['code']}\")\n        elif op == \"insert\":\n            out.append(m.insert(o[\"coin\"]))\n        elif op == \"select\":\n            out.append(m.select(o[\"code\"]))\n        elif op == \"cancel\":\n            out.append(m.cancel())\n        else:\n            raise ValueError(f\"Unknown operation {op}\")\n    return out\n";

test.describe("LLD in Python", () => {
  test("Python: the reference design runs with CPython (Pyodide) and passes Submit; its diagram is drawn", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1280", "One viewport is enough to prove the Python path.");
    test.setTimeout(150_000);
    await page.addInitScript(() => localStorage.setItem("odyssey:ide:v1:language", "python"));
    await openPractice(page);
    await expect(page.getByLabel("Language", { exact: true })).toHaveValue("python");
    await expect(page.getByRole("textbox", { name: "Your design" })).toContainText("def simulate(script)");
    await fill(page, PY_DESIGN);
    await submit(page);
    await expect(page.locator(".lpx-report[data-passed=\"true\"]")).toContainText(/Passed all \d+ scenarios\./, { timeout: 120_000 });
    await expect(page.locator(".lpx-report")).toContainText("checked and run by CPython 3.14 (Pyodide) in this browser");
    await panelTab(page, "Your design");
    await expect(page.getByRole("img", { name: /Class diagram of your code: \d+ classes/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Relations between your classes as a table" })).toContainText("declared (simulation.py:");
  });
});

/** A learner's own small design for lld-01, in one file: a machine that keeps its money in a purse. */
const OWN_JAVA = `import java.util.*;
public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Machine m = new Machine();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      if (o.op.equals("stock")) out.add(m.stock(o.str("code"), o.str("name"), o.num("price"), o.num("qty")));
      else if (o.op.equals("insert")) out.add(m.insert(o.num("coin")));
      else if (o.op.equals("select")) out.add(m.select(o.str("code")));
      else out.add("nothing to return");
    }
    return out;
  }
}
class Purse {
  private long cents = 0;
  long add(long coin) { cents += coin; return cents; }
  long take(long price) { long back = cents - price; cents = 0; return back; }
}
class Item {
  final String name; final long price; private long left;
  Item(String name, long price, long left) { this.name = name; this.price = price; this.left = left; }
  void sellOne() { left--; }
}
class Machine {
  private final Purse purse = new Purse();
  private final Map<String, Item> items = new HashMap<>();
  String stock(String code, String name, long price, long qty) { items.put(code, new Item(name, price, qty)); return "stocked " + code; }
  String insert(long coin) { return "balance " + purse.add(coin); }
  String select(String code) { Item i = items.get(code); i.sellOne(); return "dispensed " + i.name + ", change " + purse.take(i.price); }
}`;
const OWN_PYTHON = `class Purse:
    def __init__(self):
        self.cents = 0
    def add(self, coin):
        self.cents += coin
        return self.cents

class Machine:
    def __init__(self):
        self.purse = Purse()
    def insert(self, coin):
        return f"balance {self.purse.add(coin)}"

def simulate(script):
    m = Machine()
    return [m.insert(o["coin"]) if o["op"] == "insert" else o["op"] for o in script]
`;

test.describe("LLD: Simulate plays the learner's own objects", () => {
  for (const [id, label, code] of [["java", "Java", OWN_JAVA], ["python", "Python", OWN_PYTHON]] as const) {
    test(label, async ({ page }) => {
      test.setTimeout(150_000);
      await page.addInitScript((lang) => localStorage.setItem("odyssey:ide:v1:language", lang), id);
      await openPractice(page);
      await fill(page, code);
      await activate(page.getByRole("button", { name: "Simulate", exact: true }).filter({ visible: true }).first(), page);
      const sim = page.getByRole("region", { name: /^Simulation of/ });
      await expect(sim.getByText(`Your ${label} code`)).toBeVisible();
      const next = sim.getByRole("button", { name: "Next step" });
      await expect(next).toBeEnabled({ timeout: 120_000 });
      const said = sim.getByText(/asks Purse: add/).first();
      for (let i = 0; i < 40 && !(await said.isVisible()); i++) await next.click();
      await expect(said).toBeVisible();
      await sim.getByRole("slider", { name: "Step" }).press("End");
      await expect(sim.getByText(/The program gives back/).first()).toBeVisible();
    });
  }
});
