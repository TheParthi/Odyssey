int solve(vector<int>& flowers) {
    long long best = LLONG_MIN;
    int n = flowers.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (flowers[i] == flowers[j]) {
                long long sum = (long long)flowers[i] + flowers[j];
                for (int m = i + 1; m < j; m++) sum += max(flowers[m], 0);
                best = max(best, sum);
            }
        }
    }
    return (int)best;
}
