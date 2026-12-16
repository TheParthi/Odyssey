bool solve(vector<int>& nums, int k) {
    vector<bool> can(k + 1, false);
    can[0] = true;
    for (int x : nums)
        for (int s = k; s >= x; s--)
            if (can[s - x]) can[s] = true;
    return can[k];
}
