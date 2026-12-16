int solve(vector<int>& nums, int k) {
    long long lo = LLONG_MAX, hi = 0;
    for (int x : nums) { lo = min(lo, (long long)x); hi += x; }
    while (lo < hi) {
        long long s = lo + hi;
        long long mid = s >= 0 ? s / 2 : -((-s + 1) / 2);
        long long count = 0, run = 0;
        int left = 0;
        for (int right = 0; right < (int)nums.size(); right++) {
            run += nums[right];
            while (run > mid) { run -= nums[left]; left++; }
            count += right - left + 1;
        }
        if (count >= k) hi = mid; else lo = mid + 1;
    }
    return (int)lo;
}
