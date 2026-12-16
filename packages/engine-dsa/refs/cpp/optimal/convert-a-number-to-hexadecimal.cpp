string solve(long long num) {
    if (num == 0) return "0";
    const char* digits = "0123456789abcdef";
    unsigned long long x = (unsigned long long)num & 0xFFFFFFFFULL;
    string out;
    while (x != 0) { out += digits[x & 15]; x >>= 4; }
    reverse(out.begin(), out.end());
    return out;
}
