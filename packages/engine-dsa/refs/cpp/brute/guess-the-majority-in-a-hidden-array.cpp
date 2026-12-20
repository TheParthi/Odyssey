int solve(vector<int>& nums) {
    auto query = [&](int a, int b, int c, int d) {
        if (!(0 <= a && a < b && b < c && c < d && d < (int)nums.size())) abort();  // query needs 0 <= a < b < c < d < n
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
            int qi[4] = {others[0], others[1], others[2], i};
            int qj[4] = {others[0], others[1], others[2], j};
            sort(qi, qi + 4);
            sort(qj, qj + 4);
            int withI = query(qi[0], qi[1], qi[2], qi[3]);
            int withJ = query(qj[0], qj[1], qj[2], qj[3]);
            if (withI == withJ) {
                same[i] += 1;
                same[j] += 1;
            }
        }
    }
    for (int i = 0; i < n; i++) if (same[i] * 2 > n) return i;
    return -1;
}
