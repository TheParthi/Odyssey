# Planted bug: deduplication is keyed on the message content (account and amount) instead of the message id.
"""sd-036 Idempotent consumer: apply each message id once; redeliveries are recorded and skipped."""


def solve(input):
    processed = set()
    balances = {}
    duplicates = []
    for d in input["deliveries"]:
        if d["amount"] != int(d["amount"]):
            raise ValueError(f"{d['messageId']}: amounts are whole cents")
        if (d["account"], d["amount"]) in processed:
            duplicates.append(d["messageId"])
            continue
        balances[d["account"]] = balances.get(d["account"], 0) + d["amount"]
        processed.add((d["account"], d["amount"]))
    return {"balances": balances, "applied": len(processed), "duplicates": duplicates}
