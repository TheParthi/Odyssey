# Planted bug: the oat-milk swap adds oat but still uses the milk, so it is an addition, not a replacement.
# Coffee Vending Machine (lld-37): the reference design in Python.
# Add-ons are decorators that wrap a drink; a listener warns once when an ingredient runs low.
from abc import ABC, abstractmethod


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


class Beverage(ABC):
    @abstractmethod
    def name(self): ...

    @abstractmethod
    def price(self): ...

    @abstractmethod
    def needs(self): ...


class BaseDrink(Beverage):
    def __init__(self, drink_name, cost, recipe):
        self.drink_name = drink_name
        self.cost = cost
        self.recipe = recipe

    def name(self):
        return self.drink_name

    def price(self):
        return self.cost

    def needs(self):
        return self.recipe


class AddOn(Beverage):
    """Decorator: wraps a beverage and adds a price and ingredients. Add-ons stack."""

    def __init__(self, inner):
        self.inner = inner

    @abstractmethod
    def label(self): ...

    @abstractmethod
    def extra_price(self): ...

    @abstractmethod
    def extra(self): ...

    def name(self):
        return f"{self.inner.name()} + {self.label()}"

    def price(self):
        return self.inner.price() + self.extra_price()

    def needs(self):
        ing, units = self.extra()
        merged = dict(self.inner.needs())
        merged[ing] = merged.get(ing, 0) + units
        return list(merged.items())


class ExtraShot(AddOn):
    def label(self):
        return "extra shot"

    def extra_price(self):
        return 30

    def extra(self):
        return ("coffee", 1)


class Sugar(AddOn):
    def label(self):
        return "sugar"

    def extra_price(self):
        return 0

    def extra(self):
        return ("sugar", 1)


class ExtraMilk(AddOn):
    def label(self):
        return "extra milk"

    def extra_price(self):
        return 20

    def extra(self):
        return ("milk", 1)


class SwapIngredient(AddOn):
    """Decorator that replaces one ingredient with another (all of it, including earlier add-ons)."""

    def __init__(self, inner, frm, to, text, cost):
        super().__init__(inner)
        self.frm = frm
        self.to = to
        self.text = text
        self.cost = cost

    def label(self):
        return self.text

    def extra_price(self):
        return self.cost

    def extra(self):
        """A swap adds nothing of its own; it changes what the inner drink needs."""
        return (self.to, 0)

    def needs(self):
        merged = {}
        for ing, units in self.inner.needs():
            merged[ing] = merged.get(ing, 0) + units
            if ing == self.frm:
                merged[self.to] = merged.get(self.to, 0) + units
        return list(merged.items())


class Menu:
    """Factory: builds a drink from the menu and wraps the requested add-ons in order."""

    def __init__(self):
        self.drinks = {
            "espresso": lambda: BaseDrink("espresso", 100, [("coffee", 1), ("water", 1)]),
            "latte": lambda: BaseDrink("latte", 150, [("coffee", 1), ("water", 1), ("milk", 2)]),
            "cappuccino": lambda: BaseDrink("cappuccino", 140, [("coffee", 1), ("water", 1), ("milk", 1)]),
        }
        self.addons = {
            "extra-shot": ExtraShot,
            "sugar": Sugar,
            "extra-milk": ExtraMilk,
            "oat-milk": lambda b: SwapIngredient(b, "milk", "oat", "oat milk", 25),
        }

    def build(self, drink, addons):
        make = self.drinks.get(drink)
        if make is None:
            raise ValueError(f"Unknown drink {drink}")
        b = make()
        for a in addons:
            wrap = self.addons.get(a)
            if wrap is None:
                raise ValueError(f"Unknown add-on {a}")
            b = wrap(b)
        return b


class LevelListener(ABC):
    @abstractmethod
    def on_level(self, ingredient, units): ...

    @abstractmethod
    def on_refill(self, ingredient, units): ...


class LowIngredientAlert(LevelListener):
    """Alerts once when an ingredient drops below 2 units; refilling re-arms it."""

    def __init__(self):
        self.alerted = set()

    def on_level(self, ingredient, units):
        if units >= 2 or ingredient in self.alerted:
            return None
        self.alerted.add(ingredient)
        return f"{ingredient} {units} left"

    def on_refill(self, ingredient, units):
        # A refill to 2 or more re-arms the warning; a refill that is still low does not warn by itself.
        if units >= 2:
            self.alerted.discard(ingredient)


class IngredientStore:
    def __init__(self):
        self.units = {}

    def have(self, ing):
        return self.units.get(ing, 0)

    def add(self, ing, n):
        self.units[ing] = self.have(ing) + n

    def take(self, needs):
        for ing, n in needs:
            self.units[ing] = self.have(ing) - n

    def names(self):
        return sorted(self.units.keys())


class CoffeeMachine:
    def __init__(self, menu, listeners):
        self.menu = menu
        self.listeners = listeners
        self.store = IngredientStore()

    def refill(self, ing, units):
        if not is_int(units) or units < 1:
            raise ValueError("Refill must be a positive whole number")
        self.store.add(ing, units)
        for l in self.listeners:
            l.on_refill(ing, self.store.have(ing))
        return f"{ing}: {self.store.have(ing)}"

    def order(self, drink, addons, paid):
        if not is_int(paid) or paid < 0:
            raise ValueError("Payment must be a whole number of at least 0")
        b = self.menu.build(drink, addons)
        if paid < b.price():
            return f"refused: {b.name()} costs {b.price()}; {paid} returned"
        # Check every ingredient before touching any: a drink is made completely or not at all.
        for ing, n in b.needs():
            if self.store.have(ing) < n:
                return f"refused: not enough {ing} for {drink} (needs {n}, has {self.store.have(ing)}); {paid} returned"
        self.store.take(b.needs())
        low = [
            msg
            for ing in sorted(ing for ing, _ in b.needs())
            for msg in (l.on_level(ing, self.store.have(ing)) for l in self.listeners)
            if msg is not None
        ]
        head = f"{b.name()}: {b.price()}, paid {paid}, change {paid - b.price()}"
        return head if not low else f"{head} | low: {', '.join(low)}"

    def stock(self):
        names = self.store.names()
        return "empty" if not names else ", ".join(f"{n} {self.store.have(n)}" for n in names)


def simulate(script):
    m = CoffeeMachine(Menu(), [LowIngredientAlert()])
    out = []
    for o in script:
        op = o["op"]
        if op == "refill":
            out.append(m.refill(o["ingredient"], o.get("units")))
        elif op == "order":
            out.append(m.order(o["drink"], o["addons"], o.get("paid")))
        elif op == "stock":
            out.append(m.stock())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
