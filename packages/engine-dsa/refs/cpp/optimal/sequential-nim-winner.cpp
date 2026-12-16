bool solve(vector<int>& piles) {
    int k = 0, n = piles.size();
    while (k < n && piles[k] == 1) k++;
    if (k == n) return k % 2 == 1;
    return k % 2 == 0;
}
