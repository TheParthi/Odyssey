void placeTile(int pos, int n, int m, vector<bool>& filled, int& count) {
    if (pos == n * m) {
        count++;
        return;
    }
    if (filled[pos]) {
        placeTile(pos + 1, n, m, filled, count);
        return;
    }
    int r = pos / m, c = pos % m;
    if (c + 1 < m && !filled[pos + 1]) {
        filled[pos] = filled[pos + 1] = true;
        placeTile(pos + 2, n, m, filled, count);
        filled[pos] = filled[pos + 1] = false;
    }
    if (r + 1 < n) {
        filled[pos] = filled[pos + m] = true;
        placeTile(pos + 1, n, m, filled, count);
        filled[pos] = filled[pos + m] = false;
    }
}

int solve(int n, int m) {
    vector<bool> filled(n * m, false);
    int count = 0;
    placeTile(0, n, m, filled, count);
    return count;
}
