static int bestMexM(vector<int>& a, int n, int i, vector<int>& memo) {
    if (i == n) return 0;
    if (memo[i] != -1) return memo[i];
    int top = 0, mex = 0;
    vector<bool> seen(n + 2, false);
    for (int j = i; j < n; j++) {
        if (a[j] < n + 2) seen[a[j]] = true;
        while (seen[mex]) mex++;
        top = max(top, mex + bestMexM(a, n, j + 1, memo));
    }
    return memo[i] = top;
}

int solve(vector<int>& nums) {
    vector<int> memo(nums.size() + 1, -1);
    return bestMexM(nums, nums.size(), 0, memo);
}
