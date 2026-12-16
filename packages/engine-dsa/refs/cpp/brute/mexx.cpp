static int bestMexB(vector<int>& a, int n, int i) {
    if (i == n) return 0;
    int top = 0, mex = 0;
    vector<bool> seen(n + 2, false);
    for (int j = i; j < n; j++) {
        if (a[j] < n + 2) seen[a[j]] = true;
        while (seen[mex]) mex++;
        top = max(top, mex + bestMexB(a, n, j + 1));
    }
    return top;
}

int solve(vector<int>& nums) { return bestMexB(nums, nums.size(), 0); }
