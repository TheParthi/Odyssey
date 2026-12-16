long long solve(vector<int>& nums) {
    long long count = 0;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        bool hasEven = false;
        for (int j = i; j < n; j++) {
            if (nums[j] % 2 == 0) hasEven = true;
            if (hasEven) count++;
        }
    }
    return count;
}
