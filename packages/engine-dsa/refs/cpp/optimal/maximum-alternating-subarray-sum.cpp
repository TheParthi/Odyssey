long long solve(vector<int>& nums) {
    long long NEG = -1000000000000000LL;
    long long plus = nums[0], minus = NEG, ans = nums[0];
    for (int i = 1; i < (int)nums.size(); i++) {
        long long np = max(minus + nums[i], (long long)nums[i]);
        long long nm = plus - nums[i];
        plus = np; minus = nm;
        ans = max(ans, max(plus, minus));
    }
    return ans;
}
