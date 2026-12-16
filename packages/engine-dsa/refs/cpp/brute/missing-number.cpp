int solve(vector<int>& nums) {
    int n = nums.size();
    for (int v = 0; v < n; v++) {
        bool found = false;
        for (int x : nums) if (x == v) { found = true; break; }
        if (!found) return v;
    }
    return n;
}
