static int gcdMSV(int x, int y) { while (y != 0) { int r = x % y; x = y; y = r; } return x; }

static int bestMSVM(vector<int>& a, int start, int INF, vector<int>& memo) {
    int n = a.size();
    if (start == n) return 0;
    if (memo[start] != -1) return memo[start];
    int fewest = INF;
    for (int end = start; end < n; end++)
        if (gcdMSV(a[start], a[end]) > 1) fewest = min(fewest, 1 + bestMSVM(a, end + 1, INF, memo));
    return memo[start] = fewest;
}

int solve(vector<int>& nums) {
    int INF = nums.size() + 1;
    vector<int> memo(nums.size(), -1);
    int r = bestMSVM(nums, 0, INF, memo);
    return r >= INF ? -1 : r;
}
