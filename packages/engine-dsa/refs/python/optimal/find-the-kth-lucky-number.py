def solve(k: int) -> str:
    bits = bin(k + 1)[2:]
    return ''.join('4' if b == '0' else '7' for b in bits[1:])
