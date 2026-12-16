vector<int> solve(string& s) {
    int n = s.size();
    vector<int> lps(n, 0);
    for (int i = 1; i < n; i++)
        for (int k = i; k > 0; k--)
            if (s.compare(0, k, s, i - k + 1, k) == 0) { lps[i] = k; break; }
    return lps;
}
