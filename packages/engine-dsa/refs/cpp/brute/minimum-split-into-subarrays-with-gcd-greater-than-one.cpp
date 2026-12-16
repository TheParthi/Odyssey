static int gcdMSG(int x, int y) { while (y != 0) { int r = x % y; x = y; y = r; } return x; }

static int bestMSGB(vector<int>& a, int start) {
    int n = a.size();
    if (start == n) return 0;
    int fewest = n + 1, g = 0;
    for (int end = start; end < n; end++) {
        g = gcdMSG(g, a[end]);
        if (g > 1) fewest = min(fewest, 1 + bestMSGB(a, end + 1));
    }
    return fewest;
}

int solve(vector<int>& nums) { return bestMSGB(nums, 0); }
