def solve(s: str) -> bool:
    stars = s.count("*")
    for code in range(3 ** stars):
        c, open_count = code, 0
        for ch in s:
            x = ch
            if ch == "*":
                x = ("", "(", ")")[c % 3]
                c //= 3
            if x == "(":
                open_count += 1
            if x == ")":
                open_count -= 1
            if open_count < 0:
                break
        if open_count == 0:
            return True
    return False
