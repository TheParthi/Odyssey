int solve(string& s) {
    int best = 0;
    int n = s.size();
    for (int i = 0; i < n; i++) {
        set<char> seen;
        for (int j = i; j < n; j++) {
            seen.insert(s[j]);
            if (seen.size() > 2) {
                break;
            }
            best = max(best, j - i + 1);
        }
    }
    return best;
}
