int solve(vector<int>& nums) {
    const int MOD = 1000000007;
    int n = (int)nums.size();
    int count = 0;
    for (int i = 0; i < n; i++) {
        int balance = 0;
        for (int j = i; j < n; j++) {
            balance += nums[j] == 1 ? 1 : -1;
            if (balance > 0) count = (count + 1) % MOD;
        }
    }
    return count;
}
