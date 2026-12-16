int solve(vector<int>& people, int limit) {
    vector<int> w(people);
    sort(w.begin(), w.end());
    int lo = 0, hi = (int)w.size() - 1, boats = 0;
    while (lo <= hi) {
        if (w[lo] + w[hi] <= limit) lo++;
        hi--;
        boats++;
    }
    return boats;
}
