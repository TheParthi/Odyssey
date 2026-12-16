static int gcdOf(int a, int b) { while (b != 0) { int t = a % b; a = b; b = t; } return a; }

int solve(vector<vector<int>>& points) {
    int best = 1;
    for (int i = 0; i < (int)points.size(); i++) {
        map<pair<int, int>, int> slopes;
        for (int j = i + 1; j < (int)points.size(); j++) {
            int dx = points[j][0] - points[i][0], dy = points[j][1] - points[i][1];
            int g = gcdOf(abs(dx), abs(dy));
            dx /= g; dy /= g;
            if (dx < 0 || (dx == 0 && dy < 0)) { dx = -dx; dy = -dy; }
            auto key = make_pair(dx, dy);
            int c = (slopes.count(key) ? slopes[key] : 1) + 1;
            slopes[key] = c;
            best = max(best, c);
        }
    }
    return best;
}
