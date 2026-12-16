def solve(s: str) -> str:
    end = len(s) - 1
    while end >= 0 and int(s[end]) % 2 == 0:
        end -= 1
    start = 0
    while start <= end and s[start] == "0":
        start += 1
    return s[start:end + 1]
