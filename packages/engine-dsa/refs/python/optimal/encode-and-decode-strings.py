from typing import List


def encode(items: List[str]) -> str:
    return ''.join(f'{len(x)}#{x}' for x in items)


def decode(text: str) -> List[str]:
    parts = []
    i = 0
    while i < len(text):
        j = text.index('#', i)
        n = int(text[i:j])
        parts.append(text[j + 1:j + 1 + n])
        i = j + 1 + n
    return parts


def solve(strs: List[str]) -> List[str]:
    return decode(encode(strs))
