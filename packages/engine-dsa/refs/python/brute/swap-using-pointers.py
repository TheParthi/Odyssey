from typing import Any, List, Optional

def solve(A: int, B: int) -> List[int]:
    memory = [A, B]
    pA, pB = 0, 1
    value_a = memory[pA]
    value_b = memory[pB]
    memory[pA] = value_b
    memory[pB] = value_a
    return [memory[pA], memory[pB]]
