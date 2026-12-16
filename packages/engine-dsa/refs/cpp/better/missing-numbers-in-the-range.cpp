vector<int> solve(vector<int>& nums) {
    int n = (int)nums.size();
    vector<char> seen(n + 1, 0);
    for (int x : nums) if (x >= 0 && x <= n) seen[x] = 1;
    vector<int> missing;
    for (int v = 1; v <= n; v++) if (!seen[v]) missing.push_back(v);
    return missing;
}
