string solve(string& s1, string& s2) {
    string best;
    int n = s1.size(), m = s2.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            int p = 0;
            for (int x = i; x <= j && p < m; x++) if (s1[x] == s2[p]) p++;
            if (p == m) {
                if (best.empty() || j - i + 1 < (int)best.size()) best = s1.substr(i, j - i + 1);
                break;
            }
        }
    return best;
}
