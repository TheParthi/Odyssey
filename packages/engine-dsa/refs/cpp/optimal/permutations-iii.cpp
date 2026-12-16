static void p3Build(int n, vector<bool>& used, vector<int>& perm, vector<vector<int>>& result) {
    if ((int)perm.size() == n) { result.push_back(perm); return; }
    for (int v = 1; v <= n; v++) {
        if (!used[v] && (perm.empty() || (v + perm.back()) % 2 == 1)) {
            used[v] = true;
            perm.push_back(v);
            p3Build(n, used, perm, result);
            perm.pop_back();
            used[v] = false;
        }
    }
}

vector<vector<int>> solve(int n) {
    vector<vector<int>> result;
    vector<bool> used(n + 1, false);
    vector<int> perm;
    p3Build(n, used, perm, result);
    return result;
}
