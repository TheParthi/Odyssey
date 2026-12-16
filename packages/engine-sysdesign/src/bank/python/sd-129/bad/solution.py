# Planted bug: a switch is allowed as soon as green is deployed, without a passing health check.
"""sd-129 Blue-green cutover audit: replay the procedure and flag each step taken out of order."""

KNOWN = ("deploy-green", "health-ok", "health-fail", "switch", "smoke-ok", "smoke-fail", "rollback", "retire-blue")


def solve(input):
    green, live, smoke = "none", "blue", "unknown"
    violations = []
    for index, e in enumerate(input["events"]):
        if e not in KNOWN:
            raise ValueError(f"Unknown event {e}")
        reason = None
        if e == "deploy-green":
            green = "deployed"
        elif e in ("health-ok", "health-fail"):
            if green != "deployed":
                reason = "nothing deployed to check"
            else:
                green = "ready" if e == "health-ok" else "failed"
        elif e == "switch":
            if green == "none":
                reason = "green is not ready"
            elif live != "blue":
                reason = "green is already live"
            else:
                live, smoke = "green", "unknown"
        elif e in ("smoke-ok", "smoke-fail"):
            if live != "green":
                reason = "smoke tests run against live green"
            else:
                smoke = "ok" if e == "smoke-ok" else "fail"
        elif e == "rollback":
            if live != "green":
                reason = "blue is already live"
            else:
                live = "blue"
        elif live != "green" or smoke != "ok":
            reason = "green smoke test has not passed"
        if reason is not None:
            violations.append({"index": index, "event": e, "reason": reason})
    return {"valid": not violations, "live": live, "violations": violations}
