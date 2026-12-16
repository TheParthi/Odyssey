static void buildP3B(int n, vector<bool>& used, vector<int>& perm, vector<vector<int>>& result) {
    if ((int)perm.size() == n) {
        bool ok = true;
        for (int k = 1; k < n; k++) if ((perm[k] + perm[k - 1]) % 2 != 1) ok = false;
        if (ok) result.push_back(perm);
        return;
    }
    for (int v = 1; v <= n; v++) {
        if (!used[v]) { used[v] = true; perm.push_back(v); buildP3B(n, used, perm, result); perm.pop_back(); used[v] = false; }
    }
}

vector<vector<int>> solve(int n) {
    vector<vector<int>> result;
    vector<bool> used(n + 1, false);
    vector<int> perm;
    buildP3B(n, used, perm, result);
    return result;
}
