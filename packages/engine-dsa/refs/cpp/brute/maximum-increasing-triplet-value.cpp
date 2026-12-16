int solve(vector<int>& nums) {
    int n = (int)nums.size();
    int best = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            for (int k = j + 1; k < n; k++)
                if (nums[i] < nums[j] && nums[j] < nums[k])
                    best = max(best, nums[i] - nums[j] + nums[k]);
    return best;
}
