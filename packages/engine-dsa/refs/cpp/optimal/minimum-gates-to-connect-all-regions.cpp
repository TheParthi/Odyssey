static long long gateKey(long long t, long long x, long long y) {
    return (t << 42) | ((x + 1000000) << 21) | (y + 1000000);
}
int solve(string& path) {
    unordered_set<long long> points, edges;
    points.insert(gateKey(0, 0, 0));
    int x = 0, y = 0;
    for (char c : path) {
        int nx = c == 'E' ? x + 1 : c == 'W' ? x - 1 : x;
        int ny = c == 'N' ? y + 1 : c == 'S' ? y - 1 : y;
        edges.insert(nx == x ? gateKey(1, x, min(y, ny)) : gateKey(2, min(x, nx), y));
        points.insert(gateKey(0, nx, ny));
        x = nx;
        y = ny;
    }
    return (int)edges.size() - (int)points.size() + 1;
}
