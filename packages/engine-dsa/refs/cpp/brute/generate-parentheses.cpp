vector<string> solve(int n) {
    vector<string> out;
    int len = 2 * n;
    for (int mask = 0; mask < (1 << len); mask++) {
        string s;
        for (int v = mask; v > 0; v >>= 1) s = ((v & 1) ? ')' : '(') + s;
        if (s.empty()) s = "(";
        if ((int)s.size() < len) s = string(len - s.size(), '(') + s;
        int bal = 0;
        bool ok = true;
        for (char c : s) {
            bal += c == '(' ? 1 : -1;
            if (bal < 0) {
                ok = false;
                break;
            }
        }
        if (ok && bal == 0) out.push_back(s);
    }
    return out;
}
