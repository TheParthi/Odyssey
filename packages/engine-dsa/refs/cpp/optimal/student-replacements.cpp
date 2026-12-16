int solve(vector<int>& ranks) {
    int chosen = ranks[0], count = 0;
    for (size_t i = 1; i < ranks.size(); i++) {
        if (ranks[i] < chosen) {
            chosen = ranks[i];
            count++;
        }
    }
    return count;
}
