string solve(int N) {
    long long x = llabs((long long)N);
    string bits;
    while (x > 0) { bits = char('0' + x % 2) + bits; x /= 2; }
    return (!bits.empty() && bits.back() == '1') ? "Odd" : "Even";
}
