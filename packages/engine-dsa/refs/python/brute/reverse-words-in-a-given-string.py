from typing import Any, List, Optional


def solve(s: str) -> str:
    result = ''
    word = ''
    for ch in s:
        if ch != ' ':
            word += ch
        elif word:
            result = word if not result else word + ' ' + result
            word = ''
    if word:
        result = word if not result else word + ' ' + result
    return result
