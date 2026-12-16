string solve(string& num) {
    int n = num.size(), h = n / 2;
    string a = num.substr(0, h);
    int i = h - 2;
    while (i >= 0 && a[i] >= a[i + 1]) i--;
    if (i < 0) return "";
    int j = h - 1;
    while (a[j] <= a[i]) j--;
    swap(a[i], a[j]);
    reverse(a.begin() + i + 1, a.end());
    string mid = n % 2 == 1 ? string(1, num[h]) : "";
    string r(a.rbegin(), a.rend());
    return a + mid + r;
}
