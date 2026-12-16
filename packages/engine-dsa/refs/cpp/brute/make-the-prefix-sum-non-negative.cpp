int solve(vector<int>& nums) {
    vector<int> taken;
    long long sum = 0;
    int moves = 0;
    for (int v : nums) {
        sum += v;
        if (v < 0) taken.push_back(v);
        if (sum < 0) {
            size_t worst = 0;
            for (size_t k = 1; k < taken.size(); k++) if (taken[k] < taken[worst]) worst = k;
            sum -= taken[worst];
            taken.erase(taken.begin() + worst);
            moves++;
        }
    }
    return moves;
}
