int solve(string s) {
    int n = s.size();
    long long total = 0;
    for (int mask = 1; mask < (1 << n); mask++) {
        string pick;
        for (int j = 0; j < n; j++) if ((mask >> j) & 1) pick += s[j];
        set<int> sizes;
        for (size_t a = 0; a < pick.size(); a++) {
            int count = 0;
            for (size_t b = 0; b < pick.size(); b++) if (pick[b] == pick[a]) count++;
            sizes.insert(count);
        }
        if (sizes.size() == 1) total++;
    }
    return (int)(total % 1000000007LL);
}
