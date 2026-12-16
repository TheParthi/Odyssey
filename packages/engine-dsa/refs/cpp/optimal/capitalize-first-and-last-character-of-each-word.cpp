string solve(string& s) {
    string a = s;
    int n = a.size();
    for (int i = 0; i < n; i++) {
        bool starts = i == 0 || s[i - 1] == ' ';
        bool ends = i == n - 1 || s[i + 1] == ' ';
        if (a[i] != ' ' && (starts || ends) && a[i] >= 'a' && a[i] <= 'z') a[i] -= 32;
    }
    return a;
}
