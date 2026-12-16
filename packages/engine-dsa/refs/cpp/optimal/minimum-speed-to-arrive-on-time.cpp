int solve(vector<int>& dist, double hour) {
    int n = dist.size();
    long long budget = (long long)floor(hour * 100 + 0.5);
    int mx = 0;
    for (int d : dist) mx = max(mx, d);
    long long lo = 1, hi = 100LL * mx;
    int best = -1;
    while (lo <= hi) {
        long long mid = (lo + hi) / 2;
        long long whole = 0;
        for (int i = 0; i < n - 1; i++) whole += (dist[i] + mid - 1) / mid;
        if ((whole * mid + dist[n - 1]) * 100 <= budget * mid) {
            best = (int)mid;
            hi = mid - 1;
        } else {
            lo = mid + 1;
        }
    }
    return best;
}
