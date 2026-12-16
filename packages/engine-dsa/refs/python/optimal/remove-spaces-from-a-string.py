from typing import Any, List, Optional

def solve(str: str) -> str:
    return "".join(ch for ch in str if ch != " ")
