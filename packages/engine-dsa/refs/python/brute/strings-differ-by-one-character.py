from typing import Any, List, Optional


def solve(dict: List[str]) -> bool:
    words = dict
    for a in range(len(words)):
        for b in range(a + 1, len(words)):
            diff = 0
            for j in range(len(words[a])):
                if words[a][j] != words[b][j]:
                    diff += 1
            if diff == 1:
                return True
    return False
