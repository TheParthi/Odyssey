vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> seen(n + 1, 0);
    for (int x : nums) seen[x]++;
    int repeating = -1, missing = -1;
    for (int v = 1; v <= n; v++) {
        if (seen[v] == 2) repeating = v;
        else if (seen[v] == 0) missing = v;
    }
    return {repeating, missing};
}
