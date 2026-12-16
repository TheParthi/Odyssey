int solve(vector<int>& nums, int k, int m) {
    int n = nums.size(), total = 0;
    for (int l = 0; l < n; l++) {
        unordered_map<int, int> freq;
        int atLeastM = 0;
        for (int r = l; r < n; r++) {
            int c = ++freq[nums[r]];
            if (c == m) atLeastM++;
            if ((int)freq.size() > k) break;
            if ((int)freq.size() == k && atLeastM == k) total++;
        }
    }
    return total;
}
