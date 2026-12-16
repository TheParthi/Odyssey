int solve(string& s) {
    int n = s.size();
    bool sorted = true;
    char low = s[0], high = s[0];
    for (int i = 1; i < n; i++) {
        if (s[i] < s[i - 1]) sorted = false;
        if (s[i] < low) low = s[i];
        if (s[i] > high) high = s[i];
    }
    if (sorted) return 0;
    if (n == 2) return -1;
    if (s[0] == low || s[n - 1] == high) return 1;
    if (s.substr(0, n - 1).find(low) != string::npos || s.substr(1).find(high) != string::npos) return 2;
    return 3;
}
