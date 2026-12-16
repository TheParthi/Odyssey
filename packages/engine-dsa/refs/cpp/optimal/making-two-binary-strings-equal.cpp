long long solve(string& s, string& t, int flipCost, int swapCost, int crossCost) {
    long long a = 0, b = 0;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] != t[i] && s[i] == '0') a++;
        else if (s[i] != t[i]) b++;
    }
    long long pairs = min(a, b);
    long long extra = llabs(a - b);
    long long mixed = pairs * min((long long)swapCost, 2LL * flipCost);
    long long alike = (extra / 2) * min((long long)swapCost + crossCost, 2LL * flipCost);
    long long lone = (extra % 2) * (long long)flipCost;
    return mixed + alike + lone;
}
