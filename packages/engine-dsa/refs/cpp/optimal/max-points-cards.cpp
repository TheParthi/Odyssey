int solve(vector<int>& cards, int k) {
    int n = cards.size(), sum = 0;
    for (int i = 0; i < k; i++) sum += cards[i];
    int best = sum;
    for (int r = 1; r <= k; r++) {
        sum = sum - cards[k - r] + cards[n - r];
        best = max(best, sum);
    }
    return best;
}
