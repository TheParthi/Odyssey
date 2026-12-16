double solve(vector<int>& arr, int k) {
    double lo = 0, hi = 0;
    for (size_t i = 1; i < arr.size(); i++) hi = max(hi, (double)(arr[i] - arr[i - 1]));
    while (hi - lo > 1e-6) {
        double mid = (lo + hi) / 2;
        long long need = 0;
        for (size_t i = 1; i < arr.size(); i++) need += (long long)ceil((arr[i] - arr[i - 1]) / mid) - 1;
        if (need <= k) hi = mid;
        else lo = mid;
    }
    double best = 0;
    for (size_t i = 1; i < arr.size(); i++) {
        double gap = arr[i] - arr[i - 1];
        best = max(best, gap / ceil(gap / hi));
    }
    return floor(best * 1e6 + 0.5) / 1e6;
}
