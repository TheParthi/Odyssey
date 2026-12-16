int solve(vector<int>& colors) {
    int n = colors.size();
    vector<int> first(n + 1, -1), last(n + 1, -1);
    for (int i = 0; i < n; i++) {
        if (first[colors[i]] == -1) first[colors[i]] = i;
        last[colors[i]] = i;
    }
    vector<int> open;
    int best = 0;
    for (int i = 0; i < n; i++) {
        int c = colors[i];
        if (c == 0) {
            if (!open.empty()) return -1;
            continue;
        }
        if (first[c] == i) {
            open.push_back(c);
            best = max(best, (int)open.size());
        } else if (open.empty() || open.back() != c) {
            return -1;
        }
        if (last[c] == i) open.pop_back();
    }
    return best;
}
