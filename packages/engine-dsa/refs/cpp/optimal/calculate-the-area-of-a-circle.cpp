double solve(int r) {
    long long hundredths = 314LL * r * r;
    long long tenths = (hundredths + 5) / 10;
    return tenths / 10.0;
}
