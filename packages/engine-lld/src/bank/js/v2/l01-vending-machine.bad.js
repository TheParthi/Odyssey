// Planted bug: the maintenance state still adds an inserted coin to the balance, so the money is lost into the machine.
// Vending Machine (lld-01), v2: requirement change "Add a maintenance mode."
// Extends the original design with a MaintenanceState; the existing states are untouched.
// Coins are in cents. The machine's behaviour depends on its state (idle / has money).

const COINS = new Set([5, 10, 25, 100]);

class Slot {
  constructor(name, price, qty) {
    this.name = name;
    this.price = price;
    this.qty = qty;
  }
}

class Inventory {
  constructor() {
    this.slots = new Map();
  }
  stock(code, name, price, qty) {
    if (price <= 0 || qty < 0) throw new Error(`Invalid stock for ${code}: price must be positive and quantity not negative`);
    this.slots.set(code, new Slot(name, price, qty));
  }
  find(code) {
    const slot = this.slots.get(code);
    if (slot === undefined) throw new Error(`Unknown product code ${code}`);
    return slot;
  }
}

class IdleState {
  insert(m, coin) {
    m.balance += coin;
    m.state = HAS_MONEY;
    return `balance ${m.balance}`;
  }
  select() {
    return 'refused: insert money first';
  }
  cancel() {
    return 'nothing to return';
  }
}

class HasMoneyState {
  insert(m, coin) {
    m.balance += coin;
    return `balance ${m.balance}`;
  }
  select(m, code) {
    const slot = m.inventory.find(code);
    if (slot.qty === 0) return `refused: ${slot.name} sold out`;
    if (m.balance < slot.price) return `refused: need ${slot.price - m.balance} more`;
    slot.qty -= 1;
    const change = m.balance - slot.price;
    m.balance = 0;
    m.state = IDLE;
    return `dispensed ${slot.name}, change ${change}`;
  }
  cancel(m) {
    const back = m.balance;
    m.balance = 0;
    m.state = IDLE;
    return `returned ${back}`;
  }
}

class MaintenanceState {
  insert(m, coin) {
    m.balance += coin;
    return 'refused: in maintenance';
  }
  select() {
    return 'refused: in maintenance';
  }
  cancel() {
    return 'refused: in maintenance';
  }
}

const IDLE = new IdleState();
const HAS_MONEY = new HasMoneyState();
const MAINTENANCE = new MaintenanceState();

class VendingMachine {
  constructor() {
    this.state = IDLE;
    this.balance = 0;
    this.inventory = new Inventory();
  }
  insert(coin) {
    if (!COINS.has(coin)) throw new Error(`Coin ${coin} not accepted`);
    return this.state.insert(this, coin);
  }
  select(code) {
    return this.state.select(this, code);
  }
  cancel() {
    return this.state.cancel(this);
  }
  setMaintenance(on) {
    if (on) {
      if (this.state === MAINTENANCE) return 'already in maintenance';
      if (this.balance > 0) return `refused: return ${this.balance} first`;
      this.state = MAINTENANCE;
      return 'maintenance on';
    }
    if (this.state !== MAINTENANCE) throw new Error('Machine is not in maintenance');
    this.state = IDLE;
    return 'maintenance off';
  }
}

function simulate(script) {
  const m = new VendingMachine();
  return script.map((o) => {
    switch (o.op) {
      case 'stock':
        m.inventory.stock(o.code, o.name, o.price, o.qty);
        return `stocked ${o.code}`;
      case 'insert':
        return m.insert(o.coin);
      case 'select':
        return m.select(o.code);
      case 'cancel':
        return m.cancel();
      case 'maintenance':
        return m.setMaintenance(o.on);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
