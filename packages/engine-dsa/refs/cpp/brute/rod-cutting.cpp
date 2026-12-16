static int dpF(const vector<int>& price, int i, int rem) {
    if (i == 0) return rem * price[0];
    int r = dpF(price, i - 1, rem);
    if ((i + 1) <= rem) r = max(r, price[i] + dpF(price, i, rem - (i + 1)));
    return r;
}

int solve(vector<int>& price) {
    return (int)dpF(price, (int)price.size() - 1, (int)price.size());
}
