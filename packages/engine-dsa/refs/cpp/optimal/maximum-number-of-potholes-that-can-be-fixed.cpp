int solve(string road, int budget) {
    int n = road.size(), len = 0, left = budget, fixed = 0;
    vector<int> cnt(n + 1, 0);
    for (int i = 0; i < n; i++) {
        if (road[i] == 'x') len++;
        else if (len > 0) { cnt[len]++; len = 0; }
    }
    if (len > 0) cnt[len]++;
    for (int L = n; L >= 1 && left > 1; L--) {
        while (cnt[L] > 0 && left >= L + 1) { fixed += L; left -= L + 1; cnt[L]--; }
        if (cnt[L] > 0 && left > 1) { fixed += left - 1; left = 0; }
    }
    return fixed;
}
