int solve(vector<int>& marks, int k) {
    int n = marks.size();
    vector<int> bucket(n + 1, 0);
    for (int m : marks) bucket[min(n, m / k)]++;
    int atLeast = 0;
    for (int x = n; x >= 1; x--) {
        atLeast += bucket[x];
        if (atLeast >= x) return x;
    }
    return 0;
}
