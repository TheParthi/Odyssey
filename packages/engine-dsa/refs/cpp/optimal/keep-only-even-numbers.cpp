vector<int> solve(vector<int>& nums) {
    size_t write = 0;
    for (size_t read = 0; read < nums.size(); read++) {
        if (nums[read] % 2 == 0) nums[write++] = nums[read];
    }
    nums.resize(write);
    return nums;
}
