from typing import Any, List, Optional

def solve(digits: str) -> List[str]:
    keys = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz']
    out: List[str] = []

    def go(i: int, word: str) -> None:
        if i == len(digits):
            out.append(word)
            return
        for ch in keys[int(digits[i])]:
            go(i + 1, word + ch)

    go(0, '')
    return out
