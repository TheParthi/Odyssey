string solve(long long num) {
    long long u = num < 0 ? num + 4294967296LL : num;
    const string digits = "0123456789abcdef";
    string out;
    long long place = 268435456LL;
    while (place >= 1) {
        int d = 0;
        while (u >= place) { u -= place; d++; }
        if (!out.empty() || d > 0 || place == 1) out += digits[d];
        place /= 16;
    }
    return out;
}
