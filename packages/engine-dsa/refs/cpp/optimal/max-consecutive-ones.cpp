int solve(vector<int>& nums) {
    int best = 0, run = 0;
    for (int x : nums) {
        if (x == 1) best = max(best, ++run);
        else run = 0;
    }
    return best;
}
