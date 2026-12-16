int solve(vector<int>& nums, int k) {
    int n = nums.size();
    vector<int> left(n + 1, 0), right(n + 1, 0);
    int count = 0;
    for (int x : nums) for (int j = x; j <= n; j += j & -j) right[j]++;
    for (int i = 0; i < n; i++) {
        for (int j = nums[i]; j <= n; j += j & -j) right[j]--;
        int ll = 0, rl = 0;
        for (int j = nums[i] - 1; j > 0; j -= j & -j) { ll += left[j]; rl += right[j]; }
        if (ll >= k && rl >= k) count++;
        for (int j = nums[i]; j <= n; j += j & -j) left[j]++;
    }
    return count;
}
