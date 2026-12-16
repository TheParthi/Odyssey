string solve(int n) {
    if (n == 0) return "0";
    string d;
    for (int x = n; x > 0; x /= 8) d += char('0' + x % 8);
    reverse(d.begin(), d.end());
    return d;
}
