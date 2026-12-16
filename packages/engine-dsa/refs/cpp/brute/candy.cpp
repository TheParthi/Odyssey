int solve(vector<int>& ratings) {
    int n = ratings.size();
    vector<int> candy(n, 1);
    bool changed = true;
    while (changed) {
        changed = false;
        for (int i = 0; i < n; i++) {
            if (i > 0 && ratings[i] > ratings[i - 1] && candy[i] <= candy[i - 1]) {
                candy[i] = candy[i - 1] + 1;
                changed = true;
            }
            if (i < n - 1 && ratings[i] > ratings[i + 1] && candy[i] <= candy[i + 1]) {
                candy[i] = candy[i + 1] + 1;
                changed = true;
            }
        }
    }
    int sum = 0;
    for (int c : candy) sum += c;
    return sum;
}
