double solve(vector<int>& nums, int k) {
    double lo = *min_element(nums.begin(), nums.end());
    double hi = *max_element(nums.begin(), nums.end());
    for (int it = 0; it < 20; it++) {
        double mid = (lo + hi) / 2, cur = 0, prev = 0, minPrev = 0;
        bool ok = false;
        for (int i = 0; i < k; i++) cur += nums[i] - mid;
        if (cur >= 0) ok = true;
        for (int i = k; i < (int)nums.size(); i++) {
            cur += nums[i] - mid;
            prev += nums[i - k] - mid;
            minPrev = min(minPrev, prev);
            if (cur - minPrev >= 0) ok = true;
        }
        if (ok) lo = mid; else hi = mid;
    }
    return lo;
}
