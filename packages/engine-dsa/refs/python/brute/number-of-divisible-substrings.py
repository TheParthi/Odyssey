from typing import Any, List, Optional


def solve(word: str) -> int:
    weight = '11222333444555666777888999'
    count = 0
    n = len(word)
    for i in range(n):
        total = 0
        for j in range(i, n):
            total += int(weight[ord(word[j]) - 97])
            if total % (j - i + 1) == 0:
                count += 1
    return count
