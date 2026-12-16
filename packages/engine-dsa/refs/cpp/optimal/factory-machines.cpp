int solve(vector<int>& nums, int t) {
    long long lo = 1, hi = (long long)*min_element(nums.begin(), nums.end()) * t;
    while (lo < hi) {
        long long mid = (lo + hi) / 2;
        long long made = 0;
        for (int k : nums) made += mid / k;
        if (made >= t) hi = mid; else lo = mid + 1;
    }
    return (int)lo;
}
