from typing import Any, List, Optional

def solve(current: int) -> str:
    names = ["Red", "Yellow", "Green"]
    cycle = [0, 2, 1]
    pos = 0
    while cycle[pos] != current:
        pos += 1
    nxt = cycle[(pos + 1) % 3]
    return names[nxt]
