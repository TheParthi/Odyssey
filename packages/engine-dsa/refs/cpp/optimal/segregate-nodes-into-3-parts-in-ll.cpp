vector<int> solve(vector<int>& values) {
    int n = values.size();
    vector<int> next(n, -1);
    int head[3] = {-1, -1, -1}, tail[3] = {-1, -1, -1};
    for (int i = 0; i < n; i++) {
        int g = (i + 1) % 3;
        if (head[g] < 0) head[g] = i; else next[tail[g]] = i;
        tail[g] = i;
    }
    vector<int> out;
    for (int g = 0; g < 3; g++) for (int p = head[g]; p >= 0; p = next[p]) out.push_back(values[p]);
    return out;
}
