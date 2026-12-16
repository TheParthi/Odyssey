string toBinary(long long n) {
    if (n == 0) return "0";
    bool neg = n < 0;
    if (neg) n = -n;
    string bin;
    while (n > 0) { bin += char('0' + n % 2); n /= 2; }
    if (neg) bin += '-';
    reverse(bin.begin(), bin.end());
    return bin;
}

bool solve(int n, int i) {
    string bin = toBinary(n);
    int pos = (int)bin.size() - 1 - i;
    if (pos < 0) return false;
    return bin[pos] == '1';
}
