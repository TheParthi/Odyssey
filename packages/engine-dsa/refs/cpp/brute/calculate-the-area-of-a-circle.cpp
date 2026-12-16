double solve(int r) {
    long long square = 0;
    for (int k = 0; k < r; k++) square += r;
    double area = 3.14 * square;
    return floor(area * 10 + 0.5) / 10;
}
