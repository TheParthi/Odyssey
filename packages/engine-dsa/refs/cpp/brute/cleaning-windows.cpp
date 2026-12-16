int solve(vector<int>& windows, int h) {
    if ((int) windows.size() > h) {
        return -1;
    }
    int top = 0;
    for (int v : windows) {
        top = max(top, v);
    }
    for (int k = 1; k < top; k++) {
        long long hours = 0;
        for (int v : windows) {
            hours += (v + k - 1) / k;
        }
        if (hours <= h) {
            return k;
        }
    }
    return top;
}
