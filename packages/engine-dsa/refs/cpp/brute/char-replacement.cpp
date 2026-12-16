int solve(string& s, int k) {
    int best = 0, n = s.size();
    for (int i = 0; i < n; i++) {
        unordered_map<char, int> count;
        int top = 0;
        for (int j = i; j < n; j++) {
            top = max(top, ++count[s[j]]);
            if (j - i + 1 - top > k) break;
            best = max(best, j - i + 1);
        }
    }
    return best;
}
