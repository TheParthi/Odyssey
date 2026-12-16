int solve(vector<int>& piles, int h) {
    int top = *max_element(piles.begin(), piles.end());
    for (int d = 1; d < top; d++) {
        long long total = 0;
        for (int v : piles) total += (v + d - 1) / d;
        if (total <= h) return d;
    }
    return top;
}
