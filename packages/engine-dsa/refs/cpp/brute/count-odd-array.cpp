int solve(vector<int>& nums) {
    return count_if(nums.begin(), nums.end(), [](int x) { return x % 2 == 1; });
}
