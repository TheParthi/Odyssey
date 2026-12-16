static bool ppIsPal(const string& s, int a, int b) {
    string t = s.substr(a, b - a + 1);
    string r(t.rbegin(), t.rend());
    return t == r;
}

static int ppF(const string& s, vector<int>& memo, int i) {
    int n = s.size();
    if (i == n) return 0;
    if (memo[i] != -1) return memo[i];
    int best = INT_MAX;
    for (int j = i; j < n; j++) if (ppIsPal(s, i, j)) best = min(best, 1 + ppF(s, memo, j + 1));
    return memo[i] = best;
}

int solve(string& s) {
    vector<int> memo(s.size(), -1);
    return ppF(s, memo, 0) - 1;
}
