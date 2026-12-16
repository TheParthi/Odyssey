static int gcdSDB(int a, int b) { return b == 0 ? a : gcdSDB(b, a % b); }

static void placeSDB(int n, int i, vector<bool>& used, long long& count) {
    if (i > n) { count++; return; }
    for (int v = 1; v <= n; v++) {
        if (!used[v] && gcdSDB(v, i) == 1) { used[v] = true; placeSDB(n, i + 1, used, count); used[v] = false; }
    }
}

int solve(int n) {
    vector<bool> used(n + 1, false);
    long long count = 0;
    placeSDB(n, 1, used, count);
    return (int)count;
}
