bool solve(vector<int>& nums, int k) {
    long long most = 0, run = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        run = (i > 0 && nums[i] == nums[i - 1]) ? run + 1 : 1;
        most = max(most, run);
    }
    return most * k <= (long long)nums.size();
}
