static int xorCount(vector<int>& nums, int target1, int target2, int start, int want) {
    const int MOD = 1000000007;
    int n = nums.size();
    if (start == n) return 1;
    int ways = 0;
    int x = 0;
    for (int end = start; end < n; end++) {
        x ^= nums[end];
        if (x == want) {
            int next = want == target1 ? target2 : target1;
            ways = (ways + xorCount(nums, target1, target2, end + 1, next)) % MOD;
        }
    }
    return ways;
}

int solve(vector<int>& nums, int target1, int target2) {
    return xorCount(nums, target1, target2, 0, target1);
}
