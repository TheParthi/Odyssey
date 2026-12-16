int solve(vector<int>& damage, int armor) {
    long long total = 0;
    int biggest = 0;
    for (int d : damage) { total += d; biggest = max(biggest, d); }
    return (int)(total - min(biggest, armor) + 1);
}
