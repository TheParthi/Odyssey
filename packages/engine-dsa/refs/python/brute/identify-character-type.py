from typing import Any, List, Optional

def solve(ch: str) -> str:
    groups = [("Uppercase", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"), ("Lowercase", "abcdefghijklmnopqrstuvwxyz"), ("Digit", "0123456789")]
    for name, letters in groups:
        if ch in letters:
            return name
    return "Special Character"
