def solve(s: str) -> bool:
    back = ""
    for i in range(len(s) - 1, -1, -1):
        back += s[i]
    return back == s
