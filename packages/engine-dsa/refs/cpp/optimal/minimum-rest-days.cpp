int solve(vector<int>& arr) {
    int big = arr.size() + 1;
    int r = 0, c = big, g = big;
    for (int x : arr) {
        int nr = 1 + min({r, c, g});
        int nc = (x & 1) ? min(r, g) : big;
        int ng = (x & 2) ? min(r, c) : big;
        r = nr; c = nc; g = ng;
    }
    return min({r, c, g});
}
