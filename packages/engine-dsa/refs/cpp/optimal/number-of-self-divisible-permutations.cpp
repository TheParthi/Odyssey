static int sdGcd(int a, int b) { return b == 0 ? a : sdGcd(b, a % b); }

static int sdN;
static vector<long long> sdMemo;

static long long sdWays(int mask, int i) {
    if (i > sdN) return 1;
    if (sdMemo[mask] >= 0) return sdMemo[mask];
    long long total = 0;
    for (int v = 1; v <= sdN; v++)
        if ((mask & (1 << (v - 1))) == 0 && sdGcd(v, i) == 1) total += sdWays(mask | (1 << (v - 1)), i + 1);
    return sdMemo[mask] = total;
}

int solve(int n) {
    sdN = n;
    sdMemo.assign(1 << n, -1);
    return (int)sdWays(0, 1);
}
