int solve(vector<int>& nums) {
    long long total = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        long long low = nums[i], high = nums[i];
        for (size_t j = i; j < nums.size(); j++) {
            low = min(low, (long long)nums[j]);
            high = max(high, (long long)nums[j]);
            total += high - low;
        }
    }
    return (int)total;
}
