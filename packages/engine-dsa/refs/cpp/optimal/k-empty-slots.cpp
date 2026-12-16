int solve(vector<int>& flowers, int k) {
    int n = flowers.size();
    vector<int> days(n + 1, 0);
    for (int d = 1; d <= n; d++) days[flowers[d - 1]] = d;
    int best = INT_MAX, left = 1, right = k + 2, i = 2;
    while (right <= n) {
        if (i == right) {
            best = min(best, max(days[left], days[right]));
            left = right; right = left + k + 1; i = left + 1;
        } else if (days[i] < max(days[left], days[right])) {
            left = i; right = left + k + 1; i = left + 1;
        } else i++;
    }
    return best == INT_MAX ? -1 : best;
}
