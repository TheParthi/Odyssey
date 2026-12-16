static long long robMemo(const vector<int>& money, vector<long long>& memo, int lo, int i) {
    if (i < lo) return 0;
    if (i == lo) return money[lo];
    if (memo[i] != -1) return memo[i];
    return memo[i] = max(money[i] + robMemo(money, memo, lo, i - 2), robMemo(money, memo, lo, i - 1));
}

int solve(vector<int>& money) {
    int n = money.size();
    if (n == 1) return money[0];
    vector<long long> m1(n, -1), m2(n, -1);
    return (int)max(robMemo(money, m1, 0, n - 2), robMemo(money, m2, 1, n - 1));
}
