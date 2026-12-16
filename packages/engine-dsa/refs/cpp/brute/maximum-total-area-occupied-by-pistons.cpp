int solve(int height, vector<int>& positions, string& directions) {
    vector<int> pos = positions;
    vector<int> dir(pos.size());
    for (size_t i = 0; i < pos.size(); i++) dir[i] = directions[i] == 'U' ? 1 : -1;
    long long area = 0;
    for (int p : pos) area += p;
    long long best = area;
    for (long long t = 1; t <= 2LL * height; t++) {
        for (size_t i = 0; i < pos.size(); i++) {
            if (pos[i] == height && dir[i] == 1) dir[i] = -1;
            else if (pos[i] == 0 && dir[i] == -1) dir[i] = 1;
            pos[i] += dir[i];
            area += dir[i];
        }
        if (area > best) best = area;
    }
    return (int)best;
}
