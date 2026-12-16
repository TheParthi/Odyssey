// Planted bug: the maintenance state still adds an inserted coin to the balance, so the money is lost into the machine.
// Vending Machine (lld-01), v2: requirement change "Add a maintenance mode."
// Extends the original design with a MaintenanceState; the existing states are untouched.
// The machine's behaviour depends on its state (idle / has money).
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

struct Slot {
  std::string name;
  long long price;
  long long qty;
};

class Inventory {
 public:
  void stock(const std::string& code, const std::string& name, long long price, long long qty) {
    if (price <= 0 || qty < 0) odyssey::refuse("Invalid stock for " + code + ": price must be positive and quantity not negative");
    slots[code] = Slot{name, price, qty};
  }
  Slot& find(const std::string& code) {
    auto it = slots.find(code);
    if (it == slots.end()) odyssey::refuse("Unknown product code " + code);
    return it->second;
  }

 private:
  std::map<std::string, Slot> slots;
};

class VendingMachine;

class MachineState {
 public:
  virtual ~MachineState() = default;
  virtual std::string insert(VendingMachine& m, long long coin) = 0;
  virtual std::string select(VendingMachine& m, const std::string& code) = 0;
  virtual std::string cancel(VendingMachine& m) = 0;
};

class IdleState : public MachineState {
 public:
  std::string insert(VendingMachine& m, long long coin) override;
  std::string select(VendingMachine&, const std::string&) override { return "refused: insert money first"; }
  std::string cancel(VendingMachine&) override { return "nothing to return"; }
};

class HasMoneyState : public MachineState {
 public:
  std::string insert(VendingMachine& m, long long coin) override;
  std::string select(VendingMachine& m, const std::string& code) override;
  std::string cancel(VendingMachine& m) override;
};

class MaintenanceState : public MachineState {
 public:
  std::string insert(VendingMachine& m, long long coin) override;
  std::string select(VendingMachine&, const std::string&) override { return "refused: in maintenance"; }
  std::string cancel(VendingMachine&) override { return "refused: in maintenance"; }
};

IdleState IDLE;
HasMoneyState HAS_MONEY;
MaintenanceState MAINTENANCE;

class VendingMachine {
 public:
  MachineState* state = &IDLE;
  long long balance = 0;
  Inventory inventory;
  std::string insert(long long coin) {
    if (coin != 5 && coin != 10 && coin != 25 && coin != 100) odyssey::refuse("Coin " + std::to_string(coin) + " not accepted");
    return state->insert(*this, coin);
  }
  std::string select(const std::string& code) { return state->select(*this, code); }
  std::string cancel() { return state->cancel(*this); }
  std::string setMaintenance(bool on) {
    if (on) {
      if (state == &MAINTENANCE) return "already in maintenance";
      if (balance > 0) return "refused: return " + std::to_string(balance) + " first";
      state = &MAINTENANCE;
      return "maintenance on";
    }
    if (state != &MAINTENANCE) odyssey::refuse("Machine is not in maintenance");
    state = &IDLE;
    return "maintenance off";
  }
};

std::string MaintenanceState::insert(VendingMachine& m, long long coin) {
  m.balance += coin;
  return "refused: in maintenance";
}

std::string IdleState::insert(VendingMachine& m, long long coin) {
  m.balance += coin;
  m.state = &HAS_MONEY;
  return "balance " + std::to_string(m.balance);
}

std::string HasMoneyState::insert(VendingMachine& m, long long coin) {
  m.balance += coin;
  return "balance " + std::to_string(m.balance);
}

std::string HasMoneyState::select(VendingMachine& m, const std::string& code) {
  Slot& slot = m.inventory.find(code);
  if (slot.qty == 0) return "refused: " + slot.name + " sold out";
  if (m.balance < slot.price) return "refused: need " + std::to_string(slot.price - m.balance) + " more";
  slot.qty -= 1;
  long long change = m.balance - slot.price;
  m.balance = 0;
  m.state = &IDLE;
  return "dispensed " + slot.name + ", change " + std::to_string(change);
}

std::string HasMoneyState::cancel(VendingMachine& m) {
  long long back = m.balance;
  m.balance = 0;
  m.state = &IDLE;
  return "returned " + std::to_string(back);
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  VendingMachine m;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "stock") {
      m.inventory.stock(o.str("code"), o.str("name"), o.num("price"), o.num("qty"));
      out.push_back("stocked " + o.str("code"));
    } else if (o.op == "insert") out.push_back(m.insert(o.num("coin")));
    else if (o.op == "select") out.push_back(m.select(o.str("code")));
    else if (o.op == "cancel") out.push_back(m.cancel());
    else if (o.op == "maintenance") out.push_back(m.setMaintenance(o.boolean("on")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
