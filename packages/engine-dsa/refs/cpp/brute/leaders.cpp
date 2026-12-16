vector<int> solve(vector<int>& nums) {
    vector<int> out;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        bool leader = true;
        for (int j = i + 1; j < n; j++) if (nums[j] >= nums[i]) { leader = false; break; }
        if (leader) out.push_back(nums[i]);
    }
    return out;
}
