from typing import Any, List, Optional

def solve(transactions: List[int]) -> int:
    def best(i, balance):
        if i == len(transactions):
            return 0
        answer = best(i + 1, balance)
        after = balance + transactions[i]
        if after >= 0:
            answer = max(answer, 1 + best(i + 1, after))
        return answer

    return best(0, 0)
