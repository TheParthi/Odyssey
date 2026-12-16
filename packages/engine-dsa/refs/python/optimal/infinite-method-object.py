def solve(method: str) -> str:
    obj = {}
    obj[method] = lambda: method
    return obj[method]()
