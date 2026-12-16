from typing import Any, List, Optional

def solve(status: int) -> bool:
    names = ["Placed", "Packed", "Shipped", "Delivered", "Cancelled"]
    name = names[status]
    if name == "Placed":
        return True
    if name == "Packed":
        return True
    return False
