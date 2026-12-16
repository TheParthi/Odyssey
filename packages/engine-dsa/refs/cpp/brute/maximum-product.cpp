int solve(vector<int>& nums) {
    int n = nums.size();
    long long best = 0;
    bool have = false;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            for (int k = j + 1; k < n; k++)
                for (int l = k + 1; l < n; l++)
                    for (int t = l + 1; t < n; t++) {
                        long long p = (long long) nums[i] * nums[j] * nums[k] * nums[l] * nums[t];
                        if (!have || p > best) {
                            best = p;
                            have = true;
                        }
                    }
    return (int) best;
}
