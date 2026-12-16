static bool ppIsPal(const string& s, int a, int b) {
    string t = s.substr(a, b - a + 1);
    string r(t.rbegin(), t.rend());
    return t == r;
}

static int ppF(const string& s, int i) {
    int n = s.size();
    if (i == n) return 0;
    int best = INT_MAX;
    for (int j = i; j < n; j++) if (ppIsPal(s, i, j)) best = min(best, 1 + ppF(s, j + 1));
    return best;
}

int solve(string& s) {
    return ppF(s, 0) - 1;
}
