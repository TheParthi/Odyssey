vector<int> solve(vector<int>& nums) {
    int n = (int)nums.size();
    vector<int> missing;
    for (int v = 1; v <= n; v++) {
        bool found = false;
        for (int k = 0; k < n; k++) {
            if (nums[k] == v) { found = true; break; }
        }
        if (!found) missing.push_back(v);
    }
    return missing;
}
