int solve(vector<int>& forward, vector<int>& backward, vector<int>& queries) {
    int n = forward.size();
    long long total = 0;
    int at = 0;
    for (int to : queries) {
        long long ahead = 0, behind = 0;
        int pos = at;
        while (pos != to) {
            ahead += forward[pos];
            pos = (pos + 1) % n;
        }
        pos = at;
        while (pos != to) {
            behind += backward[pos];
            pos = (pos - 1 + n) % n;
        }
        total += min(ahead, behind);
        at = to;
    }
    return (int)total;
}
