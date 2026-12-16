string solve(string& N) {
    size_t s = N.find_first_not_of(" \t\n\r\f\v"), e = N.find_last_not_of(" \t\n\r\f\v");
    string t = s == string::npos ? "" : N.substr(s, e - s + 1);
    double value = t.empty() ? 0.0 : stod(t);
    long long tenThousandths = (long long)floor(value * 10000 + 0.5);
    long long q = tenThousandths + 50;
    long long cents = q >= 0 ? q / 100 : -((-q + 99) / 100);
    long long units = cents >= 0 ? cents / 100 : -((-cents + 99) / 100);
    long long rest = cents % 100;
    string r = to_string(rest);
    if (r.size() < 2) r = "0" + r;
    string printed = to_string(units) + "." + r;
    return printed;
}
