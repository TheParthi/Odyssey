int solve(int n) {
    vector<long long> cost(n + 1, 0);
    for (int x = 2; x <= n; x++) {
        cost[x] = -1;
        for (int a = 1; a < x; a++) {
            long long here = (long long)a * (x - a) + cost[a] + cost[x - a];
            if (cost[x] < 0 || here < cost[x]) cost[x] = here;
        }
    }
    return (int)cost[n];
}
