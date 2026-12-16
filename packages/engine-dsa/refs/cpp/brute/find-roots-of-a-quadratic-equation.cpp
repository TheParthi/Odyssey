// JS toFixed(2): nearest hundredth of the exact value, ties to the larger one.
static string toFixed2(double x) {
    long long n = (long long)floorl((long double)x * 100.0L + 0.5L);
    string sign = (n < 0 || (n == 0 && x < 0)) ? "-" : "";
    n = llabs(n);
    char buf[64];
    snprintf(buf, sizeof buf, "%s%lld.%02lld", sign.c_str(), n / 100, n % 100);
    return buf;
}

vector<string> solve(int a, int b, int c) {
    double d = (double)b * b - 4.0 * a * c;
    vector<string> out;
    if (d >= 0) {
        vector<double> roots;
        for (int sign : {1, -1}) roots.push_back((-b + sign * sqrt(d)) / (2.0 * a));
        sort(roots.begin(), roots.end());
        for (double r : roots) {
            string t = toFixed2(r);
            out.push_back(t == "-0.00" ? "0.00" : t);
        }
    } else {
        string re = toFixed2(-b / (2.0 * a));
        string im = toFixed2(sqrt(-d) / (2.0 * abs(a)));
        string reText = re == "-0.00" ? "0.00" : re;
        out.push_back(reText + "+i" + im);
        out.push_back(reText + "-i" + im);
    }
    return out;
}
