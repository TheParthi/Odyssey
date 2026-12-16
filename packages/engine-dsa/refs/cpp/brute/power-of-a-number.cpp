static int powerRec(int base, int e) {
    if (e == 0) return 1;
    int rest = powerRec(base, e - 1);
    return base * rest;
}

int solve(int base, int exponent) {
    return powerRec(base, exponent);
}
