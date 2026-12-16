static long long exprValue(const string& expr) {
    long long total = 0, product = 1, number = 0;
    int sign = 1;
    for (size_t i = 0; i <= expr.size(); i++) {
        char ch = i < expr.size() ? expr[i] : '+';
        if (isdigit((unsigned char)ch)) {
            number = number * 10 + (ch - '0');
            continue;
        }
        product *= number;
        number = 0;
        if (ch == '*') continue;
        total += sign * product;
        product = 1;
        sign = ch == '-' ? -1 : 1;
    }
    return total;
}

vector<string> solve(string& num, int target) {
    static const string OPS[4] = {"", "+", "-", "*"};
    vector<string> out;
    int gaps = max((int)num.size() - 1, 0);
    long long limit = 1LL << (2 * gaps);
    for (long long code = 0; code < limit; code++) {
        string expr;
        for (size_t g = 0; g < num.size(); g++) {
            if (g > 0) expr += OPS[(code >> (2 * (g - 1))) & 3];
            expr += num[g];
        }
        bool bad = false, start = true;
        for (size_t i = 0; i < expr.size(); i++) {
            char ch = expr[i];
            if (ch == '+' || ch == '-' || ch == '*') {
                start = true;
                continue;
            }
            if (start && ch == '0' && i + 1 < expr.size() && isdigit((unsigned char)expr[i + 1])) bad = true;
            start = false;
        }
        if (bad) continue;
        if (exprValue(expr) == target) out.push_back(expr);
    }
    sort(out.begin(), out.end());
    return out;
}
