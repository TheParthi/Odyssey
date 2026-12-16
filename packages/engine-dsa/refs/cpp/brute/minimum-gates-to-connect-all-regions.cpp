int solve(string& path) {
    set<string> fence, seen;
    int x = 0, y = 0, minX = 0, maxX = 0, minY = 0, maxY = 0;
    auto cell = [](int a, int b) { return to_string(a) + "," + to_string(b); };
    for (char c : path) {
        int nx = c == 'E' ? x + 1 : c == 'W' ? x - 1 : x;
        int ny = c == 'N' ? y + 1 : c == 'S' ? y - 1 : y;
        fence.insert(nx == x ? "v" + cell(x, min(y, ny)) : "h" + cell(min(x, nx), y));
        x = nx;
        y = ny;
        minX = min(minX, x);
        maxX = max(maxX, x);
        minY = min(minY, y);
        maxY = max(maxY, y);
    }
    int regions = 0;
    int moves[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int cx = minX - 1; cx <= maxX; cx++) {
        for (int cy = minY - 1; cy <= maxY; cy++) {
            if (seen.count(cell(cx, cy))) continue;
            regions++;
            seen.insert(cell(cx, cy));
            queue<pair<int, int>> q;
            q.push({cx, cy});
            while (!q.empty()) {
                auto [qx, qy] = q.front();
                q.pop();
                string walls[4] = {"v" + cell(qx + 1, qy), "v" + cell(qx, qy), "h" + cell(qx, qy + 1), "h" + cell(qx, qy)};
                for (int d = 0; d < 4; d++) {
                    int ax = qx + moves[d][0], ay = qy + moves[d][1];
                    if (ax < minX - 1 || ax > maxX || ay < minY - 1 || ay > maxY) continue;
                    if (fence.count(walls[d]) || seen.count(cell(ax, ay))) continue;
                    seen.insert(cell(ax, ay));
                    q.push({ax, ay});
                }
            }
        }
    }
    return regions - 1;
}
