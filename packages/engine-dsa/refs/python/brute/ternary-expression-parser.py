from typing import Any, List, Optional

def solve(expression: str) -> str:
    s = expression
    while len(s) > 1:
        q = s.rfind("?")
        pick = s[q + 1] if s[q - 1] == "T" else s[q + 3]
        s = s[: q - 1] + pick + s[q + 4 :]
    return s
