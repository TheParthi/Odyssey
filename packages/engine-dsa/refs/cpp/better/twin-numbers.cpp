int solve(vector<int>& nums) {
    unordered_map<int, int> freq;
    for (int x : nums) freq[x]++;
    size_t k = 0;
    while (freq[nums[k]] != 2) k++;
    return nums[k];
}
