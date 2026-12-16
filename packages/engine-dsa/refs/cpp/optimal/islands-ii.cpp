static int findRoot(vector<int>& parent, int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
    }
    return x;
}

vector<int> solve(int rows, int cols, vector<vector<int>>& ops) {
    vector<int> parent(rows * cols, -1);
    vector<int> answer;
    int count = 0;
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (auto& op : ops) {
        int r = op[0], c = op[1], id = r * cols + c;
        if (parent[id] == -1) {
            parent[id] = id;
            count++;
            for (auto& d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y < 0 || x < 0 || y >= rows || x >= cols || parent[y * cols + x] == -1) continue;
                int a = findRoot(parent, id), b = findRoot(parent, y * cols + x);
                if (a != b) {
                    parent[b] = a;
                    count--;
                }
            }
        }
        answer.push_back(count);
    }
    return answer;
}
