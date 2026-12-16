int solve(vector<long long>& nums) {
    for (long long c = 1; c <= (long long)nums.size() + 1; c++) {
        bool found = false;
        for (long long x : nums) if (x == c) found = true;
        if (!found) return (int)c;
    }
    return nums.size() + 1;
}
