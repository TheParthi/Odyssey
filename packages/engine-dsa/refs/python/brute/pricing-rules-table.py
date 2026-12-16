from typing import Any, List, Optional

def solve(items: List[Item]) -> int:
    total = 0
    for item in items:
        if item.rule == 'regular':
            cost = item.price * item.qty
        elif item.rule == 'half':
            cost = item.price * item.qty // 2
        elif item.rule == 'bogo':
            cost = item.price * ((item.qty + 1) // 2)
        else:
            cost = item.price * item.qty * 9 // 10 if item.qty >= 10 else item.price * item.qty
        total += cost
    return total
