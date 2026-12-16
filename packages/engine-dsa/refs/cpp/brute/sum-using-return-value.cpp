static int addSlow(int x, int y) {
    long long total = x;
    int step = y < 0 ? -1 : 1;
    long long n = llabs((long long)y);
    for (long long k = 0; k < n; k++) total += step;
    return (int)total;
}

int solve(int a, int b) {
    int result = addSlow(a, b);
    return result;
}
