string solve(int k) {
    int v = k + 1;
    string bits;
    while (v > 0) { bits += char('0' + (v & 1)); v >>= 1; }
    reverse(bits.begin(), bits.end());
    string a;
    for (size_t i = 1; i < bits.size(); i++) a += bits[i] == '0' ? '4' : '7';
    return a;
}
