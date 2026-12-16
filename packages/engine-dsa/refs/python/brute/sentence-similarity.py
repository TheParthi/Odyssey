from typing import Any, List, Optional


def solve(sentence1: List[str], sentence2: List[str], similarPairs: List[List[str]]) -> bool:
    if len(sentence1) != len(sentence2):
        return False
    for a, b in zip(sentence1, sentence2):
        ok = a == b
        for x, y in similarPairs:
            if (x == a and y == b) or (x == b and y == a):
                ok = True
        if not ok:
            return False
    return True
