int solve(vector<int>& nums, int limit) {
    int lo = 1, hi = *max_element(nums.begin(), nums.end());
    int ans = hi;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        long long total = 0;
        for (int v : nums) total += -(long long)floor((double)-v / mid);
        if (total <= limit) { ans = mid; hi = mid - 1; }
        else lo = mid + 1;
    }
    return ans;
}
