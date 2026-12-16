int solve(vector<int>& nums, vector<int>& colors) {
    long long before = 0, last = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        long long here = max(last, before + nums[i]);
        if (colors[i] != colors[i - 1]) here = last + nums[i];
        before = last;
        last = here;
    }
    return (int)last;
}
