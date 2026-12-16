vector<int> solve(vector<int>& price, vector<vector<int>>& queries) {
    int n = price.size();
    const long long INF = LLONG_MAX / 4;
    vector<long long> L(2 * n, INF), R(2 * n, INF);
    auto update = [&](int i, long long v) {
        int at = i + n;
        L[at] = v - i; R[at] = v + i;
        while (at > 1) {
            at >>= 1;
            L[at] = min(L[2 * at], L[2 * at + 1]);
            R[at] = min(R[2 * at], R[2 * at + 1]);
        }
    };
    auto lowest = [&](vector<long long>& t, int lo, int hi) {
        long long best = INF;
        int l = lo + n, r = hi + n + 1;
        while (l < r) {
            if (l & 1) best = min(best, t[l++]);
            if (r & 1) best = min(best, t[--r]);
            l >>= 1; r >>= 1;
        }
        return best;
    };
    for (int i = 0; i < n; i++) update(i, price[i]);
    vector<int> out;
    for (auto& q : queries) {
        if (q[0] == 1) update(q[1] - 1, q[2]);
        else {
            int k = q[1] - 1;
            out.push_back((int)min(lowest(L, 0, k) + k, lowest(R, k, n - 1) - k));
        }
    }
    return out;
}
