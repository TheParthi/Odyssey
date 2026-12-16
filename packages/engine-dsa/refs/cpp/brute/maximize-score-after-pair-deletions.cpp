static long long bestMSB(vector<int>& a, int lo, int hi) {
    if (hi - lo + 1 <= 2) return 0;
    long long x = (long long)a[lo] + a[lo + 1] + bestMSB(a, lo + 2, hi);
    long long y = (long long)a[hi - 1] + a[hi] + bestMSB(a, lo, hi - 2);
    long long z = (long long)a[lo] + a[hi] + bestMSB(a, lo + 1, hi - 1);
    return max(x, max(y, z));
}

int solve(vector<int>& nums) { return (int)bestMSB(nums, 0, (int)nums.size() - 1); }
