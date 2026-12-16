from typing import Any, List, Optional

def solve(current: int) -> str:
    names = ['Red', 'Yellow', 'Green']
    return names[(current + 2) % 3]
