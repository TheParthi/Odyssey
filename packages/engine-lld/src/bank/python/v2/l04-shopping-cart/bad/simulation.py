# Planted bug: the promotion makes every second pen free instead of every third.
# Shopping Cart (lld-04): the reference design in Python.
# Prices are in cents. Coupons are interchangeable discount rules.
from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass
class Product:
    sku: str
    name: str
    price: int
    stock: int


class Catalog:
    def __init__(self):
        self.products = {}

    def add(self, p):
        self.products[p.sku] = p

    def get(self, sku):
        p = self.products.get(sku)
        if p is None:
            raise ValueError(f"Unknown product {sku}")
        return p


@dataclass
class CartLine:
    product: Product
    qty: int

    def amount(self):
        return self.product.price * self.qty


class Coupon(ABC):
    @abstractmethod
    def discount(self, subtotal): ...


class PercentOff(Coupon):
    def __init__(self, percent):
        self.percent = percent

    def discount(self, subtotal):
        return (subtotal * self.percent) // 100


class MinSpendFlatOff(Coupon):
    def __init__(self, off, min_spend):
        self.off = off
        self.min_spend = min_spend

    def discount(self, subtotal):
        return self.off if subtotal >= self.min_spend else 0


COUPONS = {"SAVE10": PercentOff(10), "FLAT5": MinSpendFlatOff(500, 3000)}


class BuyTwoGetOneFree:
    """A line-level deal: every third unit of one product is free."""

    def __init__(self, sku):
        self.sku = sku

    def discount(self, lines):
        line = lines.get(self.sku)
        if line is None:
            return 0
        return (line.qty // 2) * line.product.price


def is_whole(x):
    if isinstance(x, bool):
        return False
    if isinstance(x, int):
        return True
    return isinstance(x, float) and x.is_integer()


class Cart:
    def __init__(self, catalog):
        self.lines = {}
        self.coupon: Coupon | None = None
        self.catalog = catalog
        self.promotions = []

    def add(self, sku, qty):
        if not is_whole(qty) or qty < 1:
            raise ValueError("Quantity must be a whole number of at least 1")
        qty = int(qty)
        product = self.catalog.get(sku)
        already = self.lines[sku].qty if sku in self.lines else 0
        if already + qty > product.stock:
            return f"refused: only {product.stock} of {product.name} in stock"
        line = self.lines.get(sku) or CartLine(product, 0)
        line.qty += qty
        self.lines[sku] = line
        return f"added {qty} × {product.name}"

    def remove(self, sku):
        if sku in self.lines:
            del self.lines[sku]
            return f"removed {sku}"
        return f"nothing to remove for {sku}"

    def apply(self, code):
        coupon = COUPONS.get(code)
        if coupon is None:
            raise ValueError(f"Unknown coupon {code}")
        self.coupon = coupon
        return f"coupon {code} applied"

    def promote(self, sku):
        product = self.catalog.get(sku)
        self.promotions.append(BuyTwoGetOneFree(sku))
        return f"promotion buy 2 get 1 free on {product.name}"

    def totals(self):
        subtotal = sum(l.amount() for l in self.lines.values())
        promo = sum(p.discount(self.lines) for p in self.promotions)
        discount = min(subtotal, promo + (self.coupon.discount(subtotal - promo) if self.coupon else 0))
        return subtotal, discount, subtotal - discount

    def checkout(self):
        if len(self.lines) == 0:
            return "refused: cart is empty"
        _, _, total = self.totals()
        for line in self.lines.values():
            line.product.stock -= line.qty
        self.lines.clear()
        self.coupon = None
        return f"order placed: {total}"


def simulate(script):
    catalog = Catalog()
    cart = Cart(catalog)
    out = []
    for o in script:
        op = o["op"]
        if op == "product":
            catalog.add(Product(o["sku"], o["name"], o["price"], o["stock"]))
            out.append(f"product {o['sku']}")
        elif op == "add":
            out.append(cart.add(o["sku"], o["qty"]))
        elif op == "remove":
            out.append(cart.remove(o["sku"]))
        elif op == "coupon":
            out.append(cart.apply(o["code"]))
        elif op == "promotion":
            out.append(cart.promote(o["sku"]))
        elif op == "total":
            s, d, t = cart.totals()
            out.append(f"subtotal {s}, discount {d}, total {t}")
        elif op == "checkout":
            out.append(cart.checkout())
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
