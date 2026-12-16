vector<int> solve(string& pat, string& txt) {
    const int B = 26, M = 101;
    int m = pat.size(), n = txt.size();
    vector<int> res;
    if (m > n) return res;
    int high = 1;
    for (int k = 1; k < m; k++) high = (high * B) % M;
    int hp = 0, hw = 0;
    for (int k = 0; k < m; k++) {
        hp = (hp * B + (pat[k] - 96)) % M;
        hw = (hw * B + (txt[k] - 96)) % M;
    }
    for (int i = 0; i + m <= n; i++) {
        if (hw == hp && txt.compare(i, m, pat) == 0) res.push_back(i);
        if (i + m < n) {
            hw = ((hw - (txt[i] - 96) * high % M) % M + M) % M;
            hw = (hw * B + (txt[i + m] - 96)) % M;
        }
    }
    return res;
}
