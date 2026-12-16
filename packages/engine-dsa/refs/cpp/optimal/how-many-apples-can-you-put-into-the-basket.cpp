int solve(vector<int>& weight) {
    vector<int> w = weight;
    sort(w.begin(), w.end());
    long long total = 0;
    int count = 0;
    for (int x : w) {
        total += x;
        if (total > 5000) break;
        count++;
    }
    return count;
}
