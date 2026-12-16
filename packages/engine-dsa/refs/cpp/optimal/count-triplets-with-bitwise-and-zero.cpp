int solve(vector<int>& nums) {
    int mx = 0;
    for (int v : nums) mx = max(mx, v);
    int full = 1;
    while (full < mx) full = full * 2 + 1;
    unordered_map<int, int> pairs;
    for (int x : nums) for (int y : nums) pairs[x & y]++;
    long long count = 0;
    for (int z : nums) {
        int fr = full & ~z;
        int sub = fr;
        while (true) {
            auto it = pairs.find(sub);
            if (it != pairs.end()) count += it->second;
            if (sub == 0) break;
            sub = (sub - 1) & fr;
        }
    }
    return (int)count;
}
