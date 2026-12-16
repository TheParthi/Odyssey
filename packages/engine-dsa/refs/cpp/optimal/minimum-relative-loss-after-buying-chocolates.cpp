vector<int> solve(vector<int>& prices, vector<vector<int>>& queries) {
    vector<long long> a(prices.begin(), prices.end());
    sort(a.begin(), a.end());
    int n = a.size();
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i];
    auto cost = [&](int from, int to, long long k, int c) {
        int split = min(max(c, from), to);
        return pre[split] - pre[from] + 2 * k * (to - split) - (pre[to] - pre[split]);
    };
    vector<int> out;
    for (auto& qr : queries) {
        long long k = qr[0];
        int m = qr[1], w = n - m;
        int lo = 0, hi = m;
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (k - a[mid] > a[mid + w] - k) lo = mid + 1; else hi = mid;
        }
        int start = lo;
        lo = 0; hi = n;
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (a[mid] <= k) lo = mid + 1; else hi = mid;
        }
        out.push_back((int)(cost(0, start, k, lo) + cost(start + w, n, k, lo)));
    }
    return out;
}
