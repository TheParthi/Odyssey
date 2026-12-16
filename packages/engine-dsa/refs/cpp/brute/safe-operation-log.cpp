string solve(vector<Op>& ops) {
    string out;
    for (size_t k = 0; k < ops.size(); k++) {
        long long a = ops[k].a, b = ops[k].b;
        const string& op = ops[k].op;
        string line;
        if (string("+-*/%").find(op) == string::npos) line = "error: unknown operator " + op;
        else if ((op == "/" || op == "%") && b == 0) line = "error: division by zero";
        else {
            long long value = op == "+" ? a + b : op == "-" ? a - b : op == "*" ? a * b : op == "/" ? a / b : a % b;
            line = llabs(value) > 1000000000LL ? "error: result out of range" : to_string(value);
        }
        if (k) out += "\n";
        out += line;
    }
    return out;
}
