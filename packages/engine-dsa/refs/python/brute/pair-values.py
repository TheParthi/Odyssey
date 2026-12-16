from typing import List


def solve(a: int, b: int) -> List[int]:
    pair = {}
    pair["first"] = a
    pair["second"] = b
    return [pair["first"], pair["second"]]
