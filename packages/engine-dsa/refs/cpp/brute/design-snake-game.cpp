vector<int> solve(int width, int height, vector<vector<int>>& food, vector<string>& moves) {
    vector<pair<int, int>> body;
    body.push_back({0, 0});
    int eaten = 0;
    bool over = false;
    vector<int> out;
    for (string& dir : moves) {
        if (over) {
            out.push_back(-1);
            continue;
        }
        int hr = body.back().first;
        int hc = body.back().second;
        int r = hr + (dir == "D" ? 1 : 0) - (dir == "U" ? 1 : 0);
        int c = hc + (dir == "R" ? 1 : 0) - (dir == "L" ? 1 : 0);
        if (r < 0 || r >= height || c < 0 || c >= width) {
            over = true;
            out.push_back(-1);
            continue;
        }
        if (eaten < (int)food.size() && food[eaten][0] == r && food[eaten][1] == c) {
            eaten++;
        } else {
            body.erase(body.begin());
        }
        bool hit = false;
        for (auto& cell : body) {
            if (cell.first == r && cell.second == c) hit = true;
        }
        if (hit) {
            over = true;
            out.push_back(-1);
            continue;
        }
        body.push_back({r, c});
        out.push_back(eaten);
    }
    return out;
}
