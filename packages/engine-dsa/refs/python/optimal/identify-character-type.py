from typing import Any, List, Optional

def solve(ch: str) -> str:
    code = ord(ch[0])
    if 65 <= code <= 90:
        return 'Uppercase'
    if 97 <= code <= 122:
        return 'Lowercase'
    if 48 <= code <= 57:
        return 'Digit'
    return 'Special Character'
