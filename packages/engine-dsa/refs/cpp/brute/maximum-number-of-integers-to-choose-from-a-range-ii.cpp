int solve(vector<int>& banned, int n, int maxSum) {
    unordered_set<int> ban(banned.begin(), banned.end());
    long long sum = 0;
    int count = 0;
    for (int x = 1; x <= n; x++) {
        if (ban.count(x)) {
            continue;
        }
        if (sum + x > maxSum) {
            break;
        }
        sum += x;
        count++;
    }
    return count;
}
