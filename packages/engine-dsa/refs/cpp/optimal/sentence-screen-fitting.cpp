int solve(vector<string>& sentence, int rows, int cols) {
    int n = sentence.size();
    vector<int> next(n), times(n);
    for (int i = 0; i < n; i++) {
        int w = i, used = 0, done = 0;
        while (used + (int)sentence[w].size() <= cols) {
            used += sentence[w].size() + 1;
            w++;
            if (w == n) {
                w = 0;
                done++;
            }
        }
        next[i] = w;
        times[i] = done;
    }
    long long count = 0;
    int w = 0;
    for (int r = 0; r < rows; r++) {
        count += times[w];
        w = next[w];
    }
    return (int)count;
}
