int solve(vector<vector<int>>& comp) {
    int n = comp.size();
    vector<bool> used(n, false);
    function<long long(int)> count = [&](int i) -> long long {
        if (i == n) return 1;
        long long ways = 0;
        for (int j = 0; j < n; j++) {
            if (comp[i][j] == 1 && !used[j]) {
                used[j] = true;
                ways = (ways + count(i + 1)) % 1000000007LL;
                used[j] = false;
            }
        }
        return ways;
    };
    return (int)count(0);
}
