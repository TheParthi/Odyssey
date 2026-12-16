static long long robLine(vector<int>& money, int lo, int hi) {
    long long prev2 = 0, prev1 = 0;
    for (int i = lo; i <= hi; i++) {
        long long take = money[i] + prev2;
        prev2 = prev1;
        prev1 = max(take, prev1);
    }
    return prev1;
}

int solve(vector<int>& money) {
    int n = money.size();
    if (n == 1) return money[0];
    return (int)max(robLine(money, 0, n - 2), robLine(money, 1, n - 1));
}
