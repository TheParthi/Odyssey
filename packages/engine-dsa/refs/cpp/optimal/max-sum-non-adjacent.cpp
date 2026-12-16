int solve(vector<int>& nums) {
    long long prev2 = 0, prev1 = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        long long take = nums[i] + prev2;
        prev2 = prev1;
        prev1 = max(take, prev1);
    }
    return (int)prev1;
}
