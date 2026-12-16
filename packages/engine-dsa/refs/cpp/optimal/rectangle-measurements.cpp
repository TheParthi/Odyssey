vector<double> solve(double length, double width) {
    long long a = (long long)floor(length * 1000 + 0.5);
    long long b = (long long)floor(width * 1000 + 0.5);
    return {(a * b) / 1000000.0, (2 * (a + b)) / 1000.0};
}
