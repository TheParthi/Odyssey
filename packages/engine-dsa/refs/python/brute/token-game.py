from typing import Any, List, Optional

def solve(n: int, k: int, moves: List[int]) -> str:
    def wins(tokens):
        for i in range(n):
            if moves[i] > tokens:
                break
            if not wins(tokens - moves[i]):
                return True
        return False

    return 'First' if wins(k) else 'Second'
