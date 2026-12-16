# Planted bug: the maintenance state still adds an inserted coin to the balance, so the money is lost into the machine.
# Vending Machine (lld-01), v2: requirement change "Add a maintenance mode."
# Extends the original design with a MaintenanceState; the existing states are untouched.
# Coins are in cents. The machine's behaviour depends on its state (idle / has money).
from abc import ABC, abstractmethod
from dataclasses import dataclass

COINS = frozenset({5, 10, 25, 100})


@dataclass
class Slot:
    name: str
    price: int
    qty: int


class Inventory:
    def __init__(self):
        self.slots = {}

    def stock(self, code, name, price, qty):
        if price <= 0 or qty < 0:
            raise ValueError(f"Invalid stock for {code}: price must be positive and quantity not negative")
        self.slots[code] = Slot(name, price, qty)

    def find(self, code):
        slot = self.slots.get(code)
        if slot is None:
            raise ValueError(f"Unknown product code {code}")
        return slot


class MachineState(ABC):
    @abstractmethod
    def insert(self, m, coin): ...

    @abstractmethod
    def select(self, m, code): ...

    @abstractmethod
    def cancel(self, m): ...


class IdleState(MachineState):
    def insert(self, m, coin):
        m.balance += coin
        m.state = HAS_MONEY
        return f"balance {m.balance}"

    def select(self, m, code):
        return "refused: insert money first"

    def cancel(self, m):
        return "nothing to return"


class HasMoneyState(MachineState):
    def insert(self, m, coin):
        m.balance += coin
        return f"balance {m.balance}"

    def select(self, m, code):
        slot = m.inventory.find(code)
        if slot.qty == 0:
            return f"refused: {slot.name} sold out"
        if m.balance < slot.price:
            return f"refused: need {slot.price - m.balance} more"
        slot.qty -= 1
        change = m.balance - slot.price
        m.balance = 0
        m.state = IDLE
        return f"dispensed {slot.name}, change {change}"

    def cancel(self, m):
        back = m.balance
        m.balance = 0
        m.state = IDLE
        return f"returned {back}"


class MaintenanceState(MachineState):
    def insert(self, m, coin):
        m.balance += coin
        return "refused: in maintenance"

    def select(self, m, code):
        return "refused: in maintenance"

    def cancel(self, m):
        return "refused: in maintenance"


IDLE = IdleState()
HAS_MONEY = HasMoneyState()
MAINTENANCE = MaintenanceState()


class VendingMachine:
    def __init__(self):
        self.state: MachineState = IDLE
        self.balance = 0
        self.inventory = Inventory()

    def insert(self, coin):
        if coin not in COINS:
            raise ValueError(f"Coin {coin} not accepted")
        return self.state.insert(self, coin)

    def select(self, code):
        return self.state.select(self, code)

    def cancel(self):
        return self.state.cancel(self)

    def set_maintenance(self, on):
        if on:
            if self.state is MAINTENANCE:
                return "already in maintenance"
            if self.balance > 0:
                return f"refused: return {self.balance} first"
            self.state = MAINTENANCE
            return "maintenance on"
        if self.state is not MAINTENANCE:
            raise ValueError("Machine is not in maintenance")
        self.state = IDLE
        return "maintenance off"


def simulate(script):
    m = VendingMachine()
    out = []
    for o in script:
        op = o["op"]
        if op == "stock":
            m.inventory.stock(o["code"], o["name"], o["price"], o["qty"])
            out.append(f"stocked {o['code']}")
        elif op == "insert":
            out.append(m.insert(o["coin"]))
        elif op == "select":
            out.append(m.select(o["code"]))
        elif op == "cancel":
            out.append(m.cancel())
        elif op == "maintenance":
            out.append(m.set_maintenance(o["on"] is True))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
