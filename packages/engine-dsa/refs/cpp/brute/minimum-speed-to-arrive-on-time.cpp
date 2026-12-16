int solve(vector<int>& dist, double hour) {
    int n = dist.size();
    long long budget = llround(hour * 100);
    if (budget <= (long long)(n - 1) * 100) return -1;
    long long speed = 0;
    bool late = true;
    while (late) {
        speed++;
        long long whole = 0;
        for (int i = 0; i < n - 1; i++) whole += (dist[i] + speed - 1) / speed;
        late = (whole * speed + dist[n - 1]) * 100 > budget * speed;
    }
    return (int)speed;
}
