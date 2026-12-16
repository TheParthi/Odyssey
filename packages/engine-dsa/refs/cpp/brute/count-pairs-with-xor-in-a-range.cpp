int solve(vector<int>& nums, int low, int high) {
    int count = 0;
    for (size_t i = 0; i < nums.size(); i++)
        for (size_t j = i + 1; j < nums.size(); j++) {
            int x = nums[i] ^ nums[j];
            if (x >= low && x <= high) count++;
        }
    return count;
}
