int solve(vector<int>& nums) {
    long long n = nums.size();
    long long missing = n * (n + 1) / 2;
    for (int x : nums) missing -= x;
    return (int)missing;
}
