int solve(int n, int k) {
    unsigned x = (unsigned)n;
    int count = 0;
    while (x != 0) { x &= x - 1; count++; }
    return count * k;
}
