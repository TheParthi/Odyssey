static int gcdMSG(int x, int y) { while (y != 0) { int r = x % y; x = y; y = r; } return x; }

static int bestMSGM(vector<int>& a, int start, vector<int>& memo) {
    int n = a.size();
    if (start == n) return 0;
    if (memo[start] != -1) return memo[start];
    int fewest = n + 1, g = 0;
    for (int end = start; end < n; end++) {
        g = gcdMSG(g, a[end]);
        if (g > 1) fewest = min(fewest, 1 + bestMSGM(a, end + 1, memo));
    }
    return memo[start] = fewest;
}

int solve(vector<int>& nums) { vector<int> memo(nums.size(), -1); return bestMSGM(nums, 0, memo); }
