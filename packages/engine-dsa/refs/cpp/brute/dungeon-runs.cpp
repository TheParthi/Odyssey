int solve(int hp, vector<int>& damage, vector<int>& requirement) {
    int n = damage.size(), total = 0;
    for (int j = 0; j < n; j++) {
        long long health = hp;
        for (int i = j; i < n; i++) {
            health -= damage[i];
            if (health >= requirement[i]) total++;
        }
    }
    return total;
}
