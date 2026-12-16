int solve(vector<int>& books) {
    long long best = 0;
    for (int r = 0; r < (int)books.size(); r++) {
        long long take = books[r];
        long long total = take;
        for (int j = r - 1; j >= 0 && take > 1; j--) {
            take = min((long long)books[j], take - 1);
            total += take;
        }
        best = max(best, total);
    }
    return (int)best;
}
