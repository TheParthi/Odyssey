int solve(vector<int>& nums) {
    int n = nums.size();
    vector<long long> best(n, 0);
    for (int j = 1; j < n; j++)
        for (int i = 0; i < j; i++) {
            long long cand = best[i] + (long long)(j - i) * nums[j];
            if (cand > best[j]) best[j] = cand;
        }
    return (int)best[n - 1];
}
