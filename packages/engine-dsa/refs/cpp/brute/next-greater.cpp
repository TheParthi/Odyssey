vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans;
    for (int i = 0; i < n; i++) {
        int found = -1;
        for (int j = i + 1; j < n; j++)
            if (nums[j] > nums[i]) { found = nums[j]; break; }
        ans.push_back(found);
    }
    return ans;
}
