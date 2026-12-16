int solve(vector<int>& nums, int k) {
    int n = (int)nums.size();
    vector<int> diffs;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (nums[i] > nums[j]) diffs.push_back(nums[i] - nums[j]);
    if ((int)diffs.size() < k) return -1;
    sort(diffs.begin(), diffs.end());
    return diffs[k - 1];
}
