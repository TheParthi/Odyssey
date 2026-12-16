long long power_of(long long base, int e) {
    if (e == 0) return 1;
    long long half = power_of(base, e / 2);
    long long square = half * half;
    return e % 2 == 1 ? square * base : square;
}

int solve(int base, int exponent) {
    return (int)power_of(base, exponent);
}
