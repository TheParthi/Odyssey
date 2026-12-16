static string solOne(const Op& o) {
    long long a = o.a, b = o.b, v;
    if (o.op == "+") v = a + b;
    else if (o.op == "-") v = a - b;
    else if (o.op == "*") v = a * b;
    else if (o.op == "/") { if (b == 0) return "error: division by zero"; v = a / b; }
    else if (o.op == "%") { if (b == 0) return "error: division by zero"; v = a % b; }
    else return "error: unknown operator " + o.op;
    return llabs(v) > 1000000000LL ? "error: result out of range" : to_string(v);
}
string solve(vector<Op>& ops) {
    string out;
    for (size_t i = 0; i < ops.size(); i++) { if (i) out += '\n'; out += solOne(ops[i]); }
    return out;
}
