def solve(s: str) -> str:
    codes = ['000', '001', '010', '011', '100', '101', '110', '111']
    return ''.join(codes[ord(c) - 48] for c in s)
