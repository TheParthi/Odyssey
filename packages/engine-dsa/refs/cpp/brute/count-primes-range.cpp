vector<int> solve(vector<vector<int>>& queries) {
    vector<int> out;
    for (auto& q : queries) {
        int l = q[0], r = q[1], count = 0;
        for (int x = max(l, 2); x <= r; x++) {
            bool prime = true;
            for (int d = 2; (long long)d * d <= x; d++) {
                if (x % d == 0) {
                    prime = false;
                    break;
                }
            }
            if (prime) count++;
        }
        out.push_back(count);
    }
    return out;
}
