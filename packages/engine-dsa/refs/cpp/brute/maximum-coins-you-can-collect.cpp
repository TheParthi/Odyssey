long long bestCoins(const vector<int>& left) {
    if (left.empty()) return 0;
    long long top = 0;
    for (size_t a = 1; a < left.size(); a++)
        for (size_t b = a + 1; b < left.size(); b++) {
            int trio[3] = {left[0], left[a], left[b]};
            sort(trio, trio + 3);
            vector<int> rest;
            for (size_t i = 0; i < left.size(); i++) if (i != 0 && i != a && i != b) rest.push_back(left[i]);
            top = max(top, trio[1] + bestCoins(rest));
        }
    return top;
}

int solve(vector<int>& piles) {
    return (int)bestCoins(piles);
}
