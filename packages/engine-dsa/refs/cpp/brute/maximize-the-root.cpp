int solve(vector<int>& a, vector<int>& p) {
    int n = a.size();
    vector<char> leaf(n, 1);
    for (int i = 1; i < n; i++) leaf[p[i - 1]] = 0;
    int x = 0;
    while (true) {
        int t = x + 1;
        vector<long long> need(n, 0);
        bool ok = true;
        for (int u = 1; u < n; u++) {
            int q = p[u - 1];
            need[u] = q == 0 ? t : need[q] + max(0LL, need[q] - a[q]);
            if (leaf[u] && a[u] < need[u]) ok = false;
        }
        if (!ok) break;
        x = t;
    }
    return a[0] + x;
}
