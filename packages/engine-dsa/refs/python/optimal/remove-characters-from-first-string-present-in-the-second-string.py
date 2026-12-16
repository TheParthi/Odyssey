def solve(str1: str, str2: str) -> str:
    banned = set(str2)
    return ''.join(ch for ch in str1 if ch not in banned)
