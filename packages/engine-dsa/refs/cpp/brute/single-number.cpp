int solve(vector<int>& nums) {
    int answer = -1;
    for (int x : nums) {
        int count = 0;
        for (int y : nums) if (y == x) count++;
        if (count == 1) answer = x;
    }
    return answer;
}
