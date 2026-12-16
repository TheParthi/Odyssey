static int nextCTB(int x, int bit) { return (x + 1) % 2 == bit ? x + 1 : x + 2; }

static int goCTB(vector<int>& a, vector<int>& b, int i, int j, int last) {
    int m = a.size(), n = b.size();
    if (i == m && j == n) return last;
    int best = 1000000;
    if (i < m) best = min(best, goCTB(a, b, i + 1, j, nextCTB(last, a[i])));
    if (j < n) best = min(best, goCTB(a, b, i, j + 1, nextCTB(last, b[j])));
    return best;
}

int solve(vector<int>& nums1, vector<int>& nums2) { return goCTB(nums1, nums2, 0, 0, 0); }
