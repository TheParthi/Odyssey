from typing import Any, List, Optional

def solve(N: int) -> int:
    s = str(N)
    text = ''
    for k in range(len(s) - 1, -1, -1):
        text += s[k]
    return int(text)
