from typing import Any, Tuple


def solve(str: Any) -> Any:
    def read_value(s: Any) -> Tuple[Any, Any]:
        t = s.lstrip()
        if t[0] == "{":
            return read_object(t[1:])
        if t[0] == "[":
            return read_array(t[1:])
        if t[0] == '"':
            end = t.index('"', 1)
            return t[1:end], t[end + 1:]
        if t.startswith("true"):
            return True, t[4:]
        if t.startswith("false"):
            return False, t[5:]
        if t.startswith("null"):
            return None, t[4:]
        k = 0
        while k < len(t) and t[k] in "0123456789.eE+-":
            k += 1
        x = float(t[:k])
        num = int(x) if x.is_integer() and abs(x) < 2 ** 53 else x
        return num, t[k:]

    def read_array(s: Any) -> Tuple[Any, Any]:
        arr = []
        rest = s.lstrip()
        if rest[0] == "]":
            return arr, rest[1:]
        while True:
            v, after = read_value(rest)
            arr.append(v)
            rest = after.lstrip()
            if rest[0] == "]":
                return arr, rest[1:]
            rest = rest[1:]

    def read_object(s: Any) -> Tuple[Any, Any]:
        obj = {}
        rest = s.lstrip()
        if rest[0] == "}":
            return obj, rest[1:]
        while True:
            key, after_key = read_value(rest)
            v, after = read_value(after_key.lstrip()[1:])
            obj[key] = v
            rest = after.lstrip()
            if rest[0] == "}":
                return obj, rest[1:]
            rest = rest[1:]

    return read_value(str)[0]
