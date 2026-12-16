vector<int> solve(vector<int>& nums) {
    int largest = nums[0], smallest = nums[0];
    for (size_t i = 0; i < nums.size(); i++) {
        bool beaten = false, undercut = false;
        for (size_t j = 0; j < nums.size(); j++) {
            if (nums[j] > nums[i]) beaten = true;
            if (nums[j] < nums[i]) undercut = true;
        }
        if (!beaten) largest = nums[i];
        if (!undercut) smallest = nums[i];
    }
    return {largest, smallest};
}
