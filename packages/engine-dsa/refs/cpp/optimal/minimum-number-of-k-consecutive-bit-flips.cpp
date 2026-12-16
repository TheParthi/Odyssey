int solve(vector<int>& nums, int k) {
    int n = nums.size();
    vector<int> ends(n + 1, 0);
    int active = 0, flips = 0;
    for (int i = 0; i < n; i++) {
        active -= ends[i];
        if ((nums[i] + active) % 2 == 0) {
            if (i + k > n) return -1;
            active++;
            ends[i + k]++;
            flips++;
        }
    }
    return flips;
}
