// JS toFixed(2): nearest hundredth of the exact value, ties to the larger one.
// long double is wide enough here to hold x * 100 exactly for a double x.
static string showFixed2(double x) {
    long long n = (long long)floorl((long double)x * 100.0L + 0.5L);
    string sign = n < 0 ? "-" : "";
    n = llabs(n);
    char buf[64];
    snprintf(buf, sizeof buf, "%s%lld.%02lld", sign.c_str(), n / 100, n % 100);
    return buf;
}

vector<string> solve(int a, int b, int c) {
    double d = (double)b * b - 4.0 * a * c;
    if (d < 0) {
        string re = showFixed2(-b / (2.0 * a));
        string im = showFixed2(sqrt(-d) / (2.0 * abs(a)));
        return {re + "+i" + im, re + "-i" + im};
    }
    double s = sqrt(d);
    double small = a > 0 ? (-b - s) / (2.0 * a) : (-b + s) / (2.0 * a);
    double large = a > 0 ? (-b + s) / (2.0 * a) : (-b - s) / (2.0 * a);
    return {showFixed2(small), showFixed2(large)};
}
