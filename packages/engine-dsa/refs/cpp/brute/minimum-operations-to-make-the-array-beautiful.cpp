int solve(vector<int>& nums) {
    int cap = 2 * *max_element(nums.begin(), nums.end());
    function<long long(size_t, int)> cost = [&](size_t i, int prev) -> long long {
        if (i == nums.size()) return 0;
        long long best = -1;
        for (int v = prev; v < cap; v += prev) {
            if (v < nums[i]) continue;
            long long sub = cost(i + 1, v);
            if (sub < 0) continue;
            long long total = v - nums[i] + sub;
            if (best < 0 || total < best) best = total;
        }
        return best;
    };
    return (int)cost(1, nums[0]);
}
