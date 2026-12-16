from typing import List


def solve(items: List[Item]) -> int:
    rules = {
        'regular': lambda p, q: p * q,
        'half': lambda p, q: p * q // 2,
        'bogo': lambda p, q: p * ((q + 1) // 2),
        'bulk': lambda p, q: p * q * 9 // 10 if q >= 10 else p * q,
    }
    return sum(rules[it.rule](it.price, it.qty) for it in items)
