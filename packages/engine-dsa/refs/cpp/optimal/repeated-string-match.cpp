static bool rsmFind(const string& t, const string& p) {
    int m = p.size();
    vector<int> pi(m, 0);
    for (int i = 1; i < m; i++) { int k = pi[i - 1]; while (k > 0 && p[i] != p[k]) k = pi[k - 1]; if (p[i] == p[k]) k++; pi[i] = k; }
    int k = 0;
    for (char c : t) {
        while (k > 0 && c != p[k]) k = pi[k - 1];
        if (c == p[k]) k++;
        if (k == m) return true;
    }
    return false;
}
int solve(string& a, string& b) {
    int copies = (b.size() + a.size() - 1) / a.size();
    string t;
    for (int i = 0; i < copies; i++) t += a;
    if (rsmFind(t, b)) return copies;
    if (rsmFind(t + a, b)) return copies + 1;
    return -1;
}
