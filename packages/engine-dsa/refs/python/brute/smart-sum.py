from typing import Any, List, Optional

from decimal import Decimal, ROUND_HALF_UP


def solve(A: str, B: str) -> str:
    total = float(A) + float(B)
    is_decimal = '.' in A or '.' in B
    if not is_decimal:
        return str(int(total))
    return str(Decimal(total).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))
