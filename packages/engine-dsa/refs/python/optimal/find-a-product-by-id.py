from typing import Any, List, Optional

def solve(products: List[Product], targetId: int) -> int:
    for i, product in enumerate(products):
        if product.id == targetId:
            return i
    return -1
