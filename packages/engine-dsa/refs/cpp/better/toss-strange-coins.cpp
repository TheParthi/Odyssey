static double tossMemo(vector<double>& prob, int target, vector<vector<double>>& memo, int i, int heads) {
    if (i == (int)prob.size()) return heads == target ? 1 : 0;
    if (memo[i][heads] != -1) return memo[i][heads];
    memo[i][heads] = prob[i] * tossMemo(prob, target, memo, i + 1, heads + 1) + (1 - prob[i]) * tossMemo(prob, target, memo, i + 1, heads);
    return memo[i][heads];
}

double solve(vector<double>& prob, int target) {
    int n = prob.size();
    vector<vector<double>> memo(n, vector<double>(n + 1, -1));
    return tossMemo(prob, target, memo, 0, 0);
}
