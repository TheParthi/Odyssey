int solve(vector<int>& digitSum) {
    const long long MOD = 1000000007LL;
    vector<int> ds(5001, 0);
    for (int v = 1; v <= 5000; v++) ds[v] = ds[v / 10] + v % 10;
    vector<int> prev = {-1};
    vector<long long> ways = {1};
    for (int t : digitSum) {
        vector<int> cur;
        for (int v = 0; v <= 5000; v++) if (ds[v] == t) cur.push_back(v);
        vector<long long> next;
        size_t j = 0;
        long long acc = 0;
        for (int value : cur) {
            while (j < prev.size() && prev[j] <= value) { acc = (acc + ways[j]) % MOD; j++; }
            next.push_back(acc);
        }
        prev = cur;
        ways = next;
    }
    long long sum = 0;
    for (long long w : ways) sum = (sum + w) % MOD;
    return (int)sum;
}
