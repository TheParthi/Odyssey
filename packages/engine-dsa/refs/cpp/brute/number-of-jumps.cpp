int solve(vector<int>& nums, int k) {
    int n = (int)nums.size();
    int count = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if ((long long)nums[i] + k < nums[j]) count++;
    return count;
}
