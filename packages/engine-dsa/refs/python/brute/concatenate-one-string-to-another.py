from typing import List


def solve(str1: str, str2: str) -> str:
    chars: List[str] = []
    for c in str1:
        chars.append(c)
    for c in str2:
        chars.append(c)
    return "".join(chars)
