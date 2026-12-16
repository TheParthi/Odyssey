int solve(string& s) {
    int n = s.size();
    vector<int> first(128, -1), last(128, -1);
    for (int i = 0; i < n; i++) { int c = s[i]; if (first[c] == -1) first[c] = i; last[c] = i; }
    int best = -1;
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            bool ok = j - i + 1 < n;
            for (int k = i; k <= j && ok; k++) {
                int c = s[k];
                if (first[c] < i || last[c] > j) ok = false;
            }
            if (ok && j - i + 1 > best) best = j - i + 1;
        }
    return best;
}
