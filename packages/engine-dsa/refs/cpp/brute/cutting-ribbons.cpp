int solve(vector<int>& ribbons, int k) {
    int longest = 0;
    for (int r : ribbons) {
        longest = max(longest, r);
    }
    for (int x = longest; x >= 1; x--) {
        long long pieces = 0;
        for (int r : ribbons) {
            pieces += r / x;
        }
        if (pieces >= k) {
            return x;
        }
    }
    return 0;
}
