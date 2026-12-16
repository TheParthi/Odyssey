def solve(method: str) -> str:
    obj = type('Obj', (), {})()
    setattr(obj, method, lambda: method)
    result = getattr(obj, method)()
    return result
