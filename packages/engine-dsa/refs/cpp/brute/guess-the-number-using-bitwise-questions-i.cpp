static int commonSetBits(int n, int num) {
    int v = n & num;
    int c = 0;
    while (v > 0) {
        c += v & 1;
        v >>= 1;
    }
    return c;
}

int solve(int n) {
    int total = commonSetBits(n, 1073741823);
    for (int x = 1; x < 1073741824; x++) {
        int ones = 0;
        for (int y = x; y > 0; y >>= 1) ones += y & 1;
        int got = commonSetBits(n, x);
        if (ones == total && got == total) return x;
    }
    return -1;
}
