long long solve(string& s) {
    const long long MAX = 2147483647LL, MIN = -2147483648LL;
    size_t i = 0;
    while (i < s.size() && s[i] == ' ') i++;
    long long sign = 1;
    if (i < s.size() && (s[i] == '+' || s[i] == '-')) {
        if (s[i] == '-') sign = -1;
        i++;
    }
    long long n = 0;
    while (i < s.size() && s[i] >= '0' && s[i] <= '9') {
        n = n * 10 + (s[i] - '0');
        if (sign * n > MAX) return MAX;
        if (sign * n < MIN) return MIN;
        i++;
    }
    return sign * n;
}
