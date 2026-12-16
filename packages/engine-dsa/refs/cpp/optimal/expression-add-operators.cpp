static void exprGo(const string& num, long long target, int i, const string& expr, long long value, long long last,
                   vector<string>& out) {
    if (i == (int)num.size()) {
        if (value == target) out.push_back(expr);
        return;
    }
    for (int j = i; j < (int)num.size(); j++) {
        if (j > i && num[i] == '0') break;
        string part = num.substr(i, j - i + 1);
        long long x = stoll(part);
        if (i == 0) {
            exprGo(num, target, j + 1, part, x, x, out);
        } else {
            exprGo(num, target, j + 1, expr + "+" + part, value + x, x, out);
            exprGo(num, target, j + 1, expr + "-" + part, value - x, -x, out);
            exprGo(num, target, j + 1, expr + "*" + part, value - last + last * x, last * x, out);
        }
    }
}

vector<string> solve(string& num, int target) {
    vector<string> out;
    exprGo(num, target, 0, "", 0, 0, out);
    sort(out.begin(), out.end());
    return out;
}
