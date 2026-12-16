static int countDigitsOf(long long m) {
    int c = 0;
    while (m > 0) {
        m /= 10;
        c++;
    }
    return c;
}

static long long revNum(long long m) {
    if (m < 10) return m;
    long long last = m % 10;
    int size = countDigitsOf(m);
    long long rest = revNum(m / 10);
    long long scale = 1;
    for (int k = 1; k < size; k++) scale *= 10;
    return last * scale + rest;
}

int solve(int n) {
    return (int)revNum(n);
}
