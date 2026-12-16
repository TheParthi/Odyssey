static long long sumInts(long long x, long long y) {
    return x + y;
}

static string sumDecimals(double x, double y) {
    long long cents = (long long)floor(x * 100 + 0.5) + (long long)floor(y * 100 + 0.5);
    string sign = cents < 0 ? "-" : "";
    long long a = cents < 0 ? -cents : cents;
    string frac = to_string(a % 100);
    if (frac.size() < 2) frac = "0" + frac;
    return sign + to_string(a / 100) + "." + frac;
}

string solve(string& A, string& B) {
    if (A.find('.') != string::npos || B.find('.') != string::npos) return sumDecimals(stod(A), stod(B));
    return to_string(sumInts(stoll(A), stoll(B)));
}
