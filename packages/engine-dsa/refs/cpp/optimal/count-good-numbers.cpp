static const long long GOOD_MOD = 1000000007LL;

static long long goodPower(long long base, long long exp) {
    if (exp == 0) return 1;
    long long half = goodPower(base, exp / 2);
    long long sq = half * half % GOOD_MOD;
    return exp % 2 == 1 ? sq * base % GOOD_MOD : sq;
}

int solve(int n) {
    long long evens = (n + 1LL) / 2, odds = n / 2;
    return (int)(goodPower(5, evens) * goodPower(4, odds) % GOOD_MOD);
}
