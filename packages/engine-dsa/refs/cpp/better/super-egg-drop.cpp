static int dropsSEM(int e, int f, vector<vector<int>>& memo) {
    if (f == 0) return 0;
    if (e == 1) return f;
    if (memo[e][f] != -1) return memo[e][f];
    int best = f;
    for (int x = 1; x <= f; x++) best = min(best, 1 + max(dropsSEM(e - 1, x - 1, memo), dropsSEM(e, f - x, memo)));
    return memo[e][f] = best;
}

int solve(int eggs, int floors) {
    vector<vector<int>> memo(eggs + 1, vector<int>(floors + 1, -1));
    return dropsSEM(eggs, floors, memo);
}
