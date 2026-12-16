double solve(vector<int>& buckets, int loss) {
    int keep = 100 - loss;
    double lo = *min_element(buckets.begin(), buckets.end());
    double hi = *max_element(buckets.begin(), buckets.end());
    for (int round = 0; round < 27; round++) {
        double mid = (lo + hi) / 2;
        double gap = 0;
        for (int b : buckets) gap += b > mid ? (b - mid) * keep : (b - mid) * 100;
        if (gap >= 0) lo = mid; else hi = mid;
    }
    return lo;
}
