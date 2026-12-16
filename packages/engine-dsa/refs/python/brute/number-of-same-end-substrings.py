from typing import Any, List, Optional


def solve(s: str, queries: List[List[int]]) -> List[int]:
    answer = []
    for l, r in queries:
        count = 0
        for i in range(l, r + 1):
            for j in range(i, r + 1):
                if s[i] == s[j]:
                    count += 1
        answer.append(count)
    return answer
