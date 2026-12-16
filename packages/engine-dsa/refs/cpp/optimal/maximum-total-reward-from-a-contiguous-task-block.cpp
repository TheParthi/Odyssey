int solve(vector<vector<int>>& tasks) {
    int n = tasks.size();
    vector<long long> ms = {0}, cs = {0};
    size_t head = 0;
    long long D = 0, SD = 0, DL = 0, best = LLONG_MIN;
    for (int r = 1; r <= n; r++) {
        D += tasks[r - 1][0];
        SD += D;
        DL += tasks[r - 1][1];
        while (head + 1 < ms.size() && ms[head + 1] * r + cs[head + 1] >= ms[head] * r + cs[head]) head++;
        best = max(best, DL - SD + ms[head] * r + cs[head]);
        long long m = D, c = SD - DL - (long long)r * D;
        while (ms.size() - head >= 2) {
            size_t z = ms.size();
            __int128 lhs = (__int128)(cs[z - 2] - c) * (ms[z - 1] - ms[z - 2]);
            __int128 rhs = (__int128)(cs[z - 2] - cs[z - 1]) * (m - ms[z - 2]);
            if (lhs > rhs) break;
            ms.pop_back();
            cs.pop_back();
        }
        ms.push_back(m);
        cs.push_back(c);
    }
    return (int)best;
}
