vector<int> solve(vector<int>& nums, int m) {
    int full = (1 << m) - 1;
    vector<int> dist(1 << m, -1), queue;
    for (int x : nums) {
        if (dist[x] == -1) {
            dist[x] = 0;
            queue.push_back(x);
        }
    }
    for (size_t h = 0; h < queue.size(); h++) {
        int x = queue[h];
        for (int b = 0; b < m; b++) {
            int y = x ^ (1 << b);
            if (dist[y] == -1) {
                dist[y] = dist[x] + 1;
                queue.push_back(y);
            }
        }
    }
    vector<int> ans;
    for (int x : nums) ans.push_back(m - dist[x ^ full]);
    return ans;
}
