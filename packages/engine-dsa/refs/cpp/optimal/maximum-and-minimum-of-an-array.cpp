vector<int> solve(vector<int>& nums) {
    int largest = nums[0], smallest = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        if (nums[i] > largest) largest = nums[i];
        if (nums[i] < smallest) smallest = nums[i];
    }
    return {largest, smallest};
}
