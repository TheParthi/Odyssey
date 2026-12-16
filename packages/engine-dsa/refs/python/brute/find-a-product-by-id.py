from typing import Any, List, Optional

def solve(products: List[Product], targetId: int) -> int:
    matches = []
    for i in range(len(products)):
        if products[i].id == targetId:
            matches.append(i)
    if not matches:
        return -1
    return matches[0]
