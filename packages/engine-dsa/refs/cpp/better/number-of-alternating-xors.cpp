int solve(vector<int>& nums, int target1, int target2) {
    const long long MOD = 1000000007;
    int n = nums.size();
    vector<int> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] ^ nums[i];
    vector<long long> odd(n + 1, 0), even(n + 1, 0);
    even[0] = 1;
    for (int i = 1; i <= n; i++) {
        for (int j = 0; j < i; j++) {
            int block = pre[i] ^ pre[j];
            if (block == target1) odd[i] = (odd[i] + even[j]) % MOD;
            else if (block == target2) even[i] = (even[i] + odd[j]) % MOD;
        }
    }
    return (int)((odd[n] + even[n]) % MOD);
}
