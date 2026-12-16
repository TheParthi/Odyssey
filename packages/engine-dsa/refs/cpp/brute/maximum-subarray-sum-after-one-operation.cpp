int solve(vector<int>& nums) {
    int n = nums.size();
    long long best = LLONG_MIN;
    for (int sq = 0; sq < n; sq++)
        for (int i = 0; i <= sq; i++) {
            long long sum = 0;
            for (int j = i; j < n; j++) {
                sum += j == sq ? (long long)nums[j] * nums[j] : nums[j];
                if (j >= sq) best = max(best, sum);
            }
        }
    return (int)best;
}
