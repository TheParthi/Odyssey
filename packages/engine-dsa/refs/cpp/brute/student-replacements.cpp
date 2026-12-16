int solve(vector<int>& ranks) {
    int count = 0;
    for (int i = 1; i < (int)ranks.size(); i++) {
        bool better = true;
        for (int j = 0; j < i; j++) if (ranks[j] <= ranks[i]) better = false;
        if (better) count++;
    }
    return count;
}
