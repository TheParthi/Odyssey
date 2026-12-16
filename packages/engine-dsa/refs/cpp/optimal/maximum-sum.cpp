int solve(vector<int>& nums) {
    long long total = 0, run = 0, bestMid = 0;
    for (int x : nums) {
        total += x;
        run = max(0LL, run + x);
        bestMid = max(bestMid, run);
    }
    return (int)(2 * bestMid - total);
}
