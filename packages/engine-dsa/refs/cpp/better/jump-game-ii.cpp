int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> jumps(n, INT_MAX / 2);
    jumps[0] = 0;
    for (int i = 0; i < n; i++)
        for (long long j = i + 1; j <= (long long)i + nums[i] && j < n; j++)
            jumps[j] = min(jumps[j], jumps[i] + 1);
    return jumps[n - 1];
}
