int solve(vector<int>& piles) {
    vector<int> a(piles);
    sort(a.begin(), a.end());
    int total = 0;
    for (size_t i = a.size() / 3; i < a.size(); i += 2) total += a[i];
    return total;
}
