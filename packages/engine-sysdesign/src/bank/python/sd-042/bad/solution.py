# Planted bug: # requires at least one more level, so 'sensors/#' does not match 'sensors' itself.
"""sd-042 MQTT topic wildcards: + matches one level, # matches the rest (including the parent)."""


def validate(flt):
    levels = flt.split("/")
    for i, lvl in enumerate(levels):
        if "#" in lvl and (lvl != "#" or i != len(levels) - 1):
            raise ValueError(f"Invalid filter {flt}: # must be a whole, final level")
        if "+" in lvl and lvl != "+":
            raise ValueError(f"Invalid filter {flt}: + must be a whole level")
    return levels


def matches(flt, topic):
    for i, f in enumerate(flt):
        if i >= len(topic):
            return False
        if f == "#":
            return True
        if f != "+" and f != topic[i]:
            return False
    return len(flt) == len(topic)


def solve(input):
    text = input["topic"]
    if text == "" or "+" in text or "#" in text:
        raise ValueError("A published topic must be non-empty and contain no wildcards")
    topic = text.split("/")
    return sorted({s["client"] for s in input["subscriptions"] if matches(validate(s["filter"]), topic)})
