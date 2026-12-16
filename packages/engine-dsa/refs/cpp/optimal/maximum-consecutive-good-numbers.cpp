int solve(vector<int>& nums, vector<int>& goodNumbers) {
    unordered_set<int> good(goodNumbers.begin(), goodNumbers.end());
    int run = 0, best = 0;
    for (int x : nums) {
        if (good.count(x)) best = max(best, ++run);
        else run = 0;
    }
    return best;
}
