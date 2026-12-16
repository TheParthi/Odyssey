static long long robLine(const vector<int>& money, int lo, int i) {
    if (i < lo) return 0;
    if (i == lo) return money[lo];
    return max(money[i] + robLine(money, lo, i - 2), robLine(money, lo, i - 1));
}

int solve(vector<int>& money) {
    int n = money.size();
    if (n == 1) return money[0];
    return (int)max(robLine(money, 0, n - 2), robLine(money, 1, n - 1));
}
