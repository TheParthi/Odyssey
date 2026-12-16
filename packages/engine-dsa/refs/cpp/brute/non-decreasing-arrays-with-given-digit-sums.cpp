int solve(vector<int>& digitSum) {
    vector<vector<int>> lists;
    for (int t : digitSum) {
        vector<int> allowed;
        for (int v = 0; v <= 5000; v++) {
            int sum = 0;
            for (int q = v; q > 0; q /= 10) sum += q % 10;
            if (sum == t) allowed.push_back(v);
        }
        lists.push_back(allowed);
    }
    function<long long(size_t, int)> place = [&](size_t pos, int low) -> long long {
        if (pos == lists.size()) return 1;
        long long ways = 0;
        for (int value : lists[pos]) {
            if (value >= low) ways += place(pos + 1, value);
        }
        return ways;
    };
    return (int)(place(0, 0) % 1000000007LL);
}
