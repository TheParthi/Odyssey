# Planted bug: max-age is preferred over s-maxage in a shared cache.
"""sd-013 Shared cache policy: may a shared cache store this response, for how long, and is it fresh now?"""
import re


def parse_directives(header):
    """Directive name to its value, or True for a bare directive."""
    out = {}
    for part in header.split(","):
        raw_name, *rest = part.split("=")
        name = raw_name.strip().lower()
        if name == "":
            continue
        out[name] = True if not rest else re.sub(r'^"|"$', "", "=".join(rest).strip())
    return out


def seconds(v):
    if v is None or v is True or not re.fullmatch(r"\d+", v):
        return None
    return int(v)


def decision(storable, lifetime, servable, reason):
    return {"storable": storable, "freshnessLifetime": lifetime, "servableNow": servable, "reason": reason}


def solve(input):
    age = input["ageSeconds"]
    if not age >= 0:
        raise ValueError("ageSeconds must not be negative")
    d = parse_directives(input["cacheControl"])
    if "no-store" in d:
        return decision(False, 0, False, "no-store forbids any cache from keeping it")
    if "private" in d:
        return decision(False, 0, False, "private: only the user’s own browser may keep it, never a shared cache")
    s_max_age = seconds(d.get("s-maxage"))
    max_age = seconds(d.get("max-age"))
    if input["requestHasAuthorization"] and "public" not in d and s_max_age is None and "must-revalidate" not in d:
        return decision(False, 0, False, "the request was authorised and the response does not say a shared cache may keep it")
    if "no-cache" in d:
        lifetime = 0
    elif max_age is not None:
        lifetime = max_age
    elif s_max_age is not None:
        lifetime = s_max_age
    else:
        lifetime = 0
    servable = age < lifetime
    return decision(True, lifetime, servable, "fresh" if servable else "stale: revalidate")
