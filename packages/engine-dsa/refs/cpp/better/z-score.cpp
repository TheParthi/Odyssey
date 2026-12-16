int solve(vector<int>& marks, int k) {
    vector<int> sorted = marks;
    sort(sorted.begin(), sorted.end(), greater<int>());
    int x = 0;
    while (x < (int)sorted.size() && sorted[x] >= (x + 1) * k) x += 1;
    return x;
}
