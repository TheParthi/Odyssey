bool solve(int n, int m, vector<vector<int>>& edges) {
    long long total = 1;
    for (int i = 0; i < n; i++) total *= m;
    vector<int> color(n);
    for (long long code = 0; code < total; code++) {
        long long c = code;
        for (int v = 0; v < n; v++) {
            color[v] = c % m;
            c /= m;
        }
        bool ok = true;
        for (auto& e : edges)
            if (color[e[0]] == color[e[1]]) {
                ok = false;
                break;
            }
        if (ok) return true;
    }
    return false;
}
