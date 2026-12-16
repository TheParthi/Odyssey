void reverseRange(vector<string>& a, int lo, int hi) {
    while (lo < hi) swap(a[lo++], a[hi--]);
}

vector<string> solve(vector<string>& s) {
    int n = s.size();
    reverseRange(s, 0, n - 1);
    int start = 0;
    for (int end = 0; end <= n; end++) {
        if (end == n || s[end] == " ") {
            reverseRange(s, start, end - 1);
            start = end + 1;
        }
    }
    return s;
}
