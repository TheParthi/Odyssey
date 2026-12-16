int solve(vector<int>& candies, int k) {
    unordered_map<int, int> count;
    for (int x : candies) count[x]++;
    for (int j = 0; j < k; j++) {
        if (--count[candies[j]] == 0) count.erase(candies[j]);
    }
    int best = count.size();
    for (int i = k; i < (int)candies.size(); i++) {
        if (--count[candies[i]] == 0) count.erase(candies[i]);
        count[candies[i - k]]++;
        best = max(best, (int)count.size());
    }
    return best;
}
