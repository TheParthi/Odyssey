static int bsBest(const vector<int>& a, int i) {
    int n = a.size();
    if (i == n) return 0;
    int skip = 1 + bsBest(a, i + 1);
    int end = i + a[i] + 1;
    if (end > n) return skip;
    return min(skip, bsBest(a, end));
}

int solve(vector<int>& a) {
    return bsBest(a, 0);
}
