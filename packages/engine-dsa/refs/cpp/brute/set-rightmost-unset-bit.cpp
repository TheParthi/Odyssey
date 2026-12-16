int solve(int n) {
    string bin;
    for (long long m = n; m > 0; m /= 2) bin += char('0' + m % 2);
    if (bin.empty()) bin = "0";
    reverse(bin.begin(), bin.end());
    int len = bin.size();
    for (int k = len - 1; k >= 0; k--)
        if (bin[k] == '0') return (int)(n + (1LL << (len - 1 - k)));
    return (int)(n + (1LL << len));
}
