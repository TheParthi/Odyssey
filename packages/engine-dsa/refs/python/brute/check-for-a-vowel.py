from typing import Any, List, Optional

def solve(ch: str) -> bool:
    vowels = "aeiouAEIOU"
    for k in range(len(vowels)):
        if vowels[k] == ch:
            return True
    return False
