int solve(vector<int>& arr) {
    unordered_map<int, int> cnt, sum;
    cnt[0] = 1;
    sum[0] = 0;
    int x = 0, total = 0;
    for (int t = 1; t <= (int)arr.size(); t++) {
        x ^= arr[t - 1];
        int c = cnt[x], s = sum[x];
        total += c * (t - 1) - s;
        cnt[x] = c + 1;
        sum[x] = s + t;
    }
    return total;
}
