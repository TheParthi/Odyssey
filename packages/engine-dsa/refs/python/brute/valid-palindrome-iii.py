def solve(s: str, k: int) -> bool:
    def delete(i: int, j: int) -> int:
        if i >= j:
            return 0
        if s[i] == s[j]:
            return delete(i + 1, j - 1)
        return 1 + min(delete(i + 1, j), delete(i, j - 1))

    return delete(0, len(s) - 1) <= k
