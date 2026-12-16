static int dpF(const vector<int>& price, vector<vector<int>>& memo, int i, int rem) {
    if (i == 0) return rem * price[0];
    if (memo[i][rem] != -1) return memo[i][rem];
    int r = dpF(price, memo, i - 1, rem);
    if ((i + 1) <= rem) r = max(r, price[i] + dpF(price, memo, i, rem - (i + 1)));
    return memo[i][rem] = r;
}

int solve(vector<int>& price) {
    int cap = (int)price.size();
    vector<vector<int>> memo(price.size(), vector<int>(cap + 1, -1));
    return (int)dpF(price, memo, (int)price.size() - 1, cap);
}
