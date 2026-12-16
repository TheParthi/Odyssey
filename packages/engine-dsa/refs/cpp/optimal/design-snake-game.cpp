vector<int> solve(int width, int height, vector<vector<int>>& food, vector<string>& moves) {
    deque<int> body{0};
    unordered_set<int> cells{0};
    int eaten = 0;
    bool over = false;
    vector<int> out;
    for (auto& d : moves) {
        if (over) { out.push_back(-1); continue; }
        int head = body.back();
        int r = head / width + (d == "D") - (d == "U");
        int c = head % width + (d == "R") - (d == "L");
        if (r < 0 || r >= height || c < 0 || c >= width) { over = true; out.push_back(-1); continue; }
        int key = r * width + c;
        if (eaten < (int)food.size() && food[eaten][0] == r && food[eaten][1] == c) eaten++;
        else { cells.erase(body.front()); body.pop_front(); }
        if (cells.count(key)) { over = true; out.push_back(-1); continue; }
        body.push_back(key); cells.insert(key);
        out.push_back(eaten);
    }
    return out;
}
