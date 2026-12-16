from typing import List


def solve(regular: List[int], express: List[int], expressCost: int) -> List[int]:
    reg, exp = 0, expressCost
    costs = []
    for r, e in zip(regular, express):
        reg, exp = min(reg, exp) + r, min(reg + expressCost, exp) + e
        costs.append(min(reg, exp))
    return costs
