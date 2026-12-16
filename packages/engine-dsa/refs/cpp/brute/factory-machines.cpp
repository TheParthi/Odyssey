int solve(vector<int>& nums, int t) {
    int time = 0;
    long long made = 0;
    while (made < t) {
        time++;
        made = 0;
        for (int k : nums) made += time / k;
    }
    return time;
}
