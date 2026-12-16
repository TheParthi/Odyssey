static void placeLovely(int i, int cost, int k, const vector<int>& nums, vector<bool>& used, int& best) {
    int n = nums.size();
    if (i == n) {
        best = min(best, cost);
        return;
    }
    for (int v = max(0, i - k); v <= min(n - 1, i + k); v++) {
        if (!used[v]) {
            used[v] = true;
            placeLovely(i + 1, cost + abs(nums[i] - v), k, nums, used, best);
            used[v] = false;
        }
    }
}

int solve(vector<int>& nums, int k) {
    vector<bool> used(nums.size(), false);
    int best = INT_MAX;
    placeLovely(0, 0, k, nums, used, best);
    return best;
}
