from typing import Any, List, Optional

from decimal import Decimal, ROUND_FLOOR
import math


def to_fixed2(x: float) -> str:
    # JS toFixed(2): nearest hundredth of the exact value, ties to the larger one
    n = int((Decimal(x) * 100 + Decimal('0.5')).to_integral_value(rounding=ROUND_FLOOR))
    sign = '-' if n < 0 or (n == 0 and x < 0) else ''
    n = abs(n)
    return f"{sign}{n // 100}.{n % 100:02d}"


def solve(a: int, b: int, c: int) -> List[str]:
    d = b * b - 4 * a * c
    out = []
    if d >= 0:
        roots = []
        for sign in (1, -1):
            roots.append((-b + sign * math.sqrt(d)) / (2 * a))
        roots.sort()
        for r in roots:
            t = to_fixed2(r)
            out.append('0.00' if t == '-0.00' else t)
    else:
        re = to_fixed2(-b / (2 * a))
        im = to_fixed2(math.sqrt(-d) / (2 * abs(a)))
        re_text = '0.00' if re == '-0.00' else re
        out.append(re_text + '+i' + im)
        out.append(re_text + '-i' + im)
    return out
