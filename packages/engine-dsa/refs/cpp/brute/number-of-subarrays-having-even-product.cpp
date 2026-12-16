long long solve(vector<int>& nums) {
    long long count = 0;
    int n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            int product = 1;
            for (int t = i; t <= j; t++) product = product * (nums[t] % 2) % 2;
            if (product == 0) count++;
        }
    return count;
}
