int solve(vector<int>& nums, int limit) {
    int top = *max_element(nums.begin(), nums.end());
    for (int d = 1; d < top; d++) {
        long long total = 0;
        for (int v : nums) total += (v + d - 1) / d;
        if (total <= limit) return d;
    }
    return top;
}
