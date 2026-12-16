int solve(vector<int>& nums) {
    auto query = [&](int a, int b, int c, int d) {
        int ones = nums[a] + nums[b] + nums[c] + nums[d];
        return ones == 2 ? 0 : (ones == 0 || ones == 4 ? 4 : 2);
    };
    int n = nums.size();
    vector<int> same(n, 1);
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            int others[3];
            int t = 0;
            for (int x = 0; x < 5 && t < 3; x++) if (x != i && x != j) others[t++] = x;
            int withI = query(others[0], others[1], others[2], i);
            int withJ = query(others[0], others[1], others[2], j);
            if (withI == withJ) {
                same[i] += 1;
                same[j] += 1;
            }
        }
    }
    for (int i = 0; i < n; i++) if (same[i] * 2 > n) return i;
    return -1;
}
