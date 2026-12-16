static int dpF(const vector<int>& wt, const vector<int>& val, int i, int rem) {
    if (i == 0) return (rem / wt[0]) * val[0];
    int r = dpF(wt, val, i - 1, rem);
    if (wt[i] <= rem) r = max(r, val[i] + dpF(wt, val, i, rem - wt[i]));
    return r;
}

int solve(vector<int>& wt, vector<int>& val, int W) {
    return (int)dpF(wt, val, (int)wt.size() - 1, W);
}
