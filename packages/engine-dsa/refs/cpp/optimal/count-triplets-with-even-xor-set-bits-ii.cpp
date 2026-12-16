static void ctParity(vector<int>& arr, long long* c) {
    c[0] = c[1] = 0;
    for (int x : arr) c[__builtin_popcount((unsigned)x) & 1]++;
}

int solve(vector<int>& a, vector<int>& b, vector<int>& c) {
    long long pa[2], pb[2], pc[2];
    ctParity(a, pa); ctParity(b, pb); ctParity(c, pc);
    long long even = pa[0] * pb[0] + pa[1] * pb[1];
    long long odd = pa[0] * pb[1] + pa[1] * pb[0];
    return (int)(even * pc[0] + odd * pc[1]);
}
