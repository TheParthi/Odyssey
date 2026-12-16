static double tossCoins(vector<double>& prob, int target, int i, int heads) {
    if (i == (int)prob.size()) return heads == target ? 1 : 0;
    return prob[i] * tossCoins(prob, target, i + 1, heads + 1) + (1 - prob[i]) * tossCoins(prob, target, i + 1, heads);
}

double solve(vector<double>& prob, int target) {
    return tossCoins(prob, target, 0, 0);
}
