static vector<string> sgGrow(int k, int n) {
    if (k == 0) return {""};
    if (k == 1) return {"0", "1", "8"};
    static const char* pairs[5][2] = {{"0", "0"}, {"1", "1"}, {"6", "9"}, {"8", "8"}, {"9", "6"}};
    vector<string> inner = sgGrow(k - 2, n), out;
    for (auto& p : pairs) {
        if (p[0][0] == '0' && k == n) continue;
        for (auto& mid : inner) out.push_back(string(p[0]) + mid + p[1]);
    }
    return out;
}

vector<string> solve(int n) {
    return sgGrow(n, n);
}
