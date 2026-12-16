int solve(string& s, int k) {
    int best = 0, n = s.size();
    for (int i = 0; i < n; i++) {
        unordered_set<char> seen;
        for (int j = i; j < n; j++) {
            seen.insert(s[j]);
            if ((int)seen.size() > k) break;
            best = max(best, j - i + 1);
        }
    }
    return best;
}
