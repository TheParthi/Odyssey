vector<int> solve(vector<int>& nums) {
    int n = nums.size(), repeating = -1, missing = -1;
    for (int v = 1; v <= n; v++) {
        int count = 0;
        for (int x : nums) if (x == v) count++;
        if (count == 2) repeating = v;
        else if (count == 0) missing = v;
    }
    return {repeating, missing};
}
