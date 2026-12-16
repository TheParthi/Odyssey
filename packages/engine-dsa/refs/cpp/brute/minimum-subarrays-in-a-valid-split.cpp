static int gcdMSV(int x, int y) { while (y != 0) { int r = x % y; x = y; y = r; } return x; }

static int bestMSVB(vector<int>& a, int start, int INF) {
    int n = a.size();
    if (start == n) return 0;
    int fewest = INF;
    for (int end = start; end < n; end++)
        if (gcdMSV(a[start], a[end]) > 1) fewest = min(fewest, 1 + bestMSVB(a, end + 1, INF));
    return fewest;
}

int solve(vector<int>& nums) { int INF = nums.size() + 1; int r = bestMSVB(nums, 0, INF); return r >= INF ? -1 : r; }
