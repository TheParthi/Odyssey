from typing import Any, List, Optional

from decimal import Decimal, ROUND_FLOOR
import math


def show(x: float) -> str:
    # JS toFixed(2): nearest hundredth of the exact value, ties to the larger one
    n = int((Decimal(x) * 100 + Decimal('0.5')).to_integral_value(rounding=ROUND_FLOOR))
    sign = '-' if n < 0 else ''
    n = abs(n)
    return f"{sign}{n // 100}.{n % 100:02d}"


def solve(a: int, b: int, c: int) -> List[str]:
    d = b * b - 4 * a * c
    if d < 0:
        re = show(-b / (2 * a))
        im = show(math.sqrt(-d) / (2 * abs(a)))
        return [re + '+i' + im, re + '-i' + im]
    s = math.sqrt(d)
    small = (-b - s) / (2 * a) if a > 0 else (-b + s) / (2 * a)
    large = (-b + s) / (2 * a) if a > 0 else (-b - s) / (2 * a)
    return [show(small), show(large)]
