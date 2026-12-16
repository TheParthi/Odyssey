int solve(vector<int>& nums) {
    long long count = 0;
    int run = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        run = (i > 0 && nums[i] > nums[i - 1]) ? run + 1 : 1;
        count += run;
    }
    return (int)count;
}
