double solve(double a, double b) {
    double gap = fabs(a - b);
    double big = (a + b + gap) / 2;
    return big;
}
