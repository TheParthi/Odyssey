double solve(vector<vector<int>>& items, int capacity) {
    int n = items.size();
    vector<bool> used(n, false);
    long long room = capacity;
    double total = 0;
    while (room > 0) {
        int best = -1;
        for (int i = 0; i < n; i++)
            if (!used[i] && (best == -1 || (long long)items[i][0] * items[best][1] > (long long)items[best][0] * items[i][1])) best = i;
        if (best == -1) return -1;
        used[best] = true;
        long long take = min(room, (long long)items[best][1]);
        total += (double)items[best][0] * take / items[best][1];
        room -= take;
    }
    return total;
}
