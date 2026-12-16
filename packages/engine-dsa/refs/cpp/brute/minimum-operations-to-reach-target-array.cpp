int solve(vector<int>& nums, vector<int>& target) {
    int ops = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        if (nums[i] == target[i]) continue;
        bool seen = false;
        for (size_t j = 0; j < i; j++) {
            if (nums[j] != target[j] && nums[j] == nums[i]) seen = true;
        }
        if (!seen) ops++;
    }
    return ops;
}
