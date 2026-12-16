int solve(vector<int>& nums) {
    int most = 0, least = INT_MAX;
    for (int x : nums) {
        int count = 0;
        for (int y : nums) if (y == x) count++;
        most = max(most, count);
        least = min(least, count);
    }
    return most + least;
}
