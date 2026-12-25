"""Writes vectors.json with Python's hashlib only, so the hashes do not come from the code they test."""
import hashlib
import json
from pathlib import Path

M = 2**64
STATEMENT = {"exchange": "Example Exchange", "coin": "COIN", "date": "2026-12-31"}
LAST_MONTH = {**STATEMENT, "date": "2026-11-30"}


def eight_bytes(number):
    return (number % M).to_bytes(8, "big")


def sha256(*parts):
    return hashlib.sha256(b"".join(parts)).hexdigest()


def statement_hash(s):
    return sha256(b"\2", f"{s['date']} {s['coin']} {s['exchange']}".encode())


def leaf_hash(statement, nonce, balance, name):
    head = bytes.fromhex(statement_hash(statement)) + bytes.fromhex(nonce)
    return sha256(b"\0", head, eight_bytes(balance), name.encode())


def joint_hash(left, right):
    sides = [eight_bytes(amount) + bytes.fromhex(code) for amount, code in (left, right)]
    return sha256(b"\1", *sides)


def nonce_at(index):
    return hashlib.sha256(f"vector nonce {index}".encode()).hexdigest()


def grow(people, add=lambda left, right: left + right, joint=joint_hash, statement=STATEMENT):
    size = 1
    while size < len(people):
        size *= 2
    people = people + [("", 0)] * (size - len(people))
    leaves = [
        (amount, leaf_hash(statement, nonce_at(k), amount, name))
        for k, (name, amount) in enumerate(people)
    ]
    rows = [leaves]
    while len(rows[-1]) > 1:
        pairs = zip(rows[-1][::2], rows[-1][1::2])
        rows.append([(add(left[0], right[0]), joint(left, right)) for left, right in pairs])
    return rows


def receipt_for(rows, index):
    nonce, path = nonce_at(index), []
    for row in rows[:-1]:
        amount, code = row[index ^ 1]
        path.append({"side": "left" if index & 1 else "right", "sum": str(amount), "hash": code})
        index >>= 1
    return {"nonce": nonce, "path": path}


def publish(rows, statement=STATEMENT):
    return {**statement, "total": str(rows[-1][0][0]), "root": rows[-1][0][1]}


vectors = []


def put(name, expect, who, balance, given, published, asked=STATEMENT):
    me = {**asked, "id": who, "balance": balance}
    vectors.append({"name": name, "expect": expect, "me": me, "receipt": given, "published": published})


def changed(given, step=None, **changes):
    """A copy of a receipt with something changed in it, or in one step of its path."""
    copy = json.loads(json.dumps(given))
    (copy if step is None else copy["path"][step]).update(changes)
    return copy


people = [
    ("ava@example.com", 110), ("dara@example.com", 50), ("mina@example.com", 180),
    ("آوا@example.com", 60), ("zero@example.com", 0),
]
tree = grow(people)
P = publish(tree)
for k, (name, balance) in enumerate(people):
    put(f"honest tree, customer {k}", "counted", name, str(balance), receipt_for(tree, k), P)
one = grow([("only@example.com", 7)])
put("a tree of one", "counted", "only@example.com", "7", receipt_for(one, 0), publish(one))
big = grow([("a", M - 2), ("b", 1)])
put("the largest total that fits", "counted", "a", str(M - 2), receipt_for(big, 0), publish(big))

R = receipt_for(tree, 0)
ME = ("ava@example.com", "110")

# Which proof is it? Printed dates, and what is really in the leaves
old = grow(people, statement=LAST_MONTH)
OLD = publish(old, LAST_MONTH)
put("last month's proof, asked about last month", "counted", *ME, receipt_for(old, 0), OLD, LAST_MONTH)
put("last month's proof, asked about this month", "other-date", *ME, receipt_for(old, 0), OLD)
for part, value in [("date", "2027-01-31"), ("coin", "OTHER"), ("exchange", "Another Exchange")]:
    asked = {**STATEMENT, part: value}
    put(f"the proof of another {part}", f"other-{part}", *ME, R, P, asked)
    put(f"the same proof with another {part} printed on it", "root", *ME, R, {**P, part: value}, asked)
put("last month's receipt for this month's root", "root", *ME, receipt_for(old, 0), P)
put("no date published", "other-date", *ME, R, {k: v for k, v in P.items() if k != "date"})
for value in ["", "31.12.2026", "2026-12-31 "]:
    put(f"asked about the date {value!r}", "my-question", *ME, R, P, {**STATEMENT, "date": value})
put("a coin with a space in it", "my-question", *ME, R, P, {**STATEMENT, "coin": "COIN Example"})
put("asked about no exchange", "my-question", *ME, R, P, {**STATEMENT, "exchange": ""})

put("somebody else's receipt, same tree", "total", "dara@example.com", "50", R, P)
put("one letter of the name changed", "root", "eva@example.com", "110", R, P)
put("capital letter in the name", "root", "Ava@example.com", "110", R, P)
put("balance one too high", "total", ME[0], "111", R, P)
put("neighbour's amount lowered to fit a higher balance", "root", ME[0], "111", changed(R, 0, sum="49"), P)
put("neighbour on the wrong side", "root", *ME, changed(R, 0, side="left"), P)
put("a neighbour's hash changed", "root", *ME, changed(R, 1, hash="00" + R["path"][1]["hash"][2:]), P)
put("another nonce", "root", *ME, changed(R, nonce=nonce_at(99)), P)
put("last step missing, its amount is zero", "root", *ME, changed(R, path=R["path"][:-1]), P)
put("first step missing", "total", *ME, changed(R, path=R["path"][1:]), P)
put("published total lowered", "total", *ME, R, {**P, "total": "300"})
put("published total written as 0400", "total", *ME, R, {**P, "total": "0" + P["total"]})
put("another published root", "root", *ME, R, {**P, "root": nonce_at(5)})
put("nothing published", "other-exchange", *ME, R, {})
put("empty name", "my-id", "", "110", R, P)
for text in ["-110", "1.5", "0110", "", "1e3", str(M)]:
    put(f"my balance as {text!r}", "my-balance", ME[0], text, R, P)
for text in ["1.5", "+50", " 50", "0x32", str(M)]:
    put(f"neighbour's amount as {text!r}", "bad-amount", *ME, changed(R, 0, sum=text), P)
put("neighbour's amount as a JSON number", "bad-amount", *ME, changed(R, 0, sum=50), P)
put("side is neither left nor right", "receipt-form", *ME, changed(R, 0, side="top"), P)
put("hash in capital letters", "receipt-form", *ME, changed(R, 0, hash=R["path"][0]["hash"].upper()), P)
put("nonce too short", "receipt-form", *ME, changed(R, nonce=R["nonce"][:62]), P)
put("no path", "receipt-form", *ME, {"nonce": R["nonce"]}, P)

# Forged trees: every hash in them is right, only the amounts are a lie
ROYA = ("roya", "380")
negative = grow([("roya", 380), ("nobody", -180), ("dara", 50)])
put("neighbour below zero", "bad-amount", *ROYA, receipt_for(negative, 0), publish(negative))
wrapped = grow([("roya", 380), ("nobody", M - 180), ("dara", 50)], add=lambda left, right: (left + right) % M)
put("neighbour so big that the sum wraps", "too-big", *ROYA, receipt_for(wrapped, 0), publish(wrapped))
over = grow([("roya", 380), ("nobody", M - 180)])
put("the same with the true sum published", "too-big", *ROYA, receipt_for(over, 0), publish(over))


def total_only(left, right):
    return sha256(b"\1", eight_bytes(max(left[0], right[0])), bytes.fromhex(left[1]), bytes.fromhex(right[1]))


for name, joint in [
    ("each side told its own amount, both sides hashed", joint_hash),
    ("the same in a tree that hashes only the total", total_only),
]:
    low = grow([("roya", 380), ("dara", 50)], add=max, joint=joint)
    put(name, "root", "dara", "50", changed(receipt_for(low, 1), 0, sum="330"), publish(low))

target = Path(__file__).with_name("vectors.json")
target.write_text(json.dumps(vectors, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(len(vectors), "vectors")
