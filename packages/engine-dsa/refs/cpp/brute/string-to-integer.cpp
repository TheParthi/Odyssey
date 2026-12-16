long long solve(string& s) {
    size_t start = 0;
    while (start < s.size() && isspace((unsigned char)s[start])) start++;
    string t = s.substr(start);
    size_t k = 0;
    if (!t.empty() && (t[0] == '+' || t[0] == '-')) k = 1;
    string digits;
    while (k < t.size() && t[k] >= '0' && t[k] <= '9') digits += t[k++];
    size_t nz = digits.find_first_not_of('0');
    digits = nz == string::npos ? "" : digits.substr(nz);
    if (digits.empty()) return 0;
    bool neg = t[0] == '-';
    if (digits.size() > 10) return neg ? -2147483648LL : 2147483647LL;
    long long n = stoll(digits) * (neg ? -1 : 1);
    return min(2147483647LL, max(-2147483648LL, n));
}
