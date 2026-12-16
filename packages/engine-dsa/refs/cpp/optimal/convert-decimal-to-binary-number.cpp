string solve(int n) {
    if (n == 0) return "0";
    string bits;
    for (int x = n; x > 0; x /= 2) bits += char('0' + x % 2);
    reverse(bits.begin(), bits.end());
    return bits;
}
