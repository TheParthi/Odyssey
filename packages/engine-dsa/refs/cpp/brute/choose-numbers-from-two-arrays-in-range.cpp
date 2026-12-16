static void goCNB(vector<int>& a, vector<int>& b, int i, long long diff, long long& count) {
    const long long MOD = 1000000007LL;
    if (i == (int)a.size()) return;
    long long ds[2] = {a[i], -(long long)b[i]};
    for (long long d : ds) {
        if (diff + d == 0) count = (count + 1) % MOD;
        goCNB(a, b, i + 1, diff + d, count);
    }
}

int solve(vector<int>& nums1, vector<int>& nums2) {
    long long count = 0;
    for (int l = 0; l < (int)nums1.size(); l++) goCNB(nums1, nums2, l, 0, count);
    return (int)count;
}
