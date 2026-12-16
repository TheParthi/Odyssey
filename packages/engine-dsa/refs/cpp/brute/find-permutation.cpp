static bool placeFPB(const string& s, int n, int pos, vector<int>& perm, vector<bool>& used) {
    if (pos == n) return true;
    for (int v = 1; v <= n; v++) {
        if (used[v]) continue;
        if (pos > 0 && s[pos - 1] == 'I' && perm[pos - 1] > v) continue;
        if (pos > 0 && s[pos - 1] == 'D' && perm[pos - 1] < v) continue;
        used[v] = true; perm.push_back(v);
        if (placeFPB(s, n, pos + 1, perm, used)) return true;
        perm.pop_back(); used[v] = false;
    }
    return false;
}

vector<int> solve(string& s) {
    int n = s.size() + 1;
    vector<int> perm;
    vector<bool> used(n + 1, false);
    placeFPB(s, n, 0, perm, used);
    return perm;
}
