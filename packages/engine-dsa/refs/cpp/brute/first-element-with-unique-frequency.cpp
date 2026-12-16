int solve(vector<int>& nums) {
    auto count = [&](int v) {
        int c = 0;
        for (int x : nums) {
            if (x == v) c++;
        }
        return c;
    };
    for (size_t i = 0; i < nums.size(); i++) {
        int f = count(nums[i]);
        bool unique = true;
        for (size_t j = 0; j < nums.size(); j++) {
            int g = count(nums[j]);
            if (nums[j] != nums[i] && g == f) unique = false;
        }
        if (unique) return nums[i];
    }
    return -1;
}
