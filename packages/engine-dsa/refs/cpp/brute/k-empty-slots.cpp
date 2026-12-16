int solve(vector<int>& flowers, int k) {
    int n = flowers.size();
    vector<bool> on(n + 2, false);
    for (int day = 1; day <= n; day++) {
        int x = flowers[day - 1];
        on[x] = true;
        for (long long yl : {(long long)x - k - 1, (long long)x + k + 1}) {
            if (yl < 1 || yl > n) continue;
            int y = (int)yl;
            if (!on[y]) continue;
            bool clear = true;
            for (int j = min(x, y) + 1; j < max(x, y); j++) {
                if (on[j]) clear = false;
            }
            if (clear) return day;
        }
    }
    return -1;
}
