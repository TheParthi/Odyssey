int solve(vector<int>& nums) {
    unordered_map<int, int> freq;
    for (int x : nums) freq[x]++;
    int first = 0, second = 0;
    for (auto& [x, c] : freq) {
        if (c > first) { second = first; first = c; }
        else if (c < first && c > second) second = c;
    }
    int answer = -1;
    for (auto& [x, c] : freq)
        if (c == second && (answer == -1 || x < answer)) answer = x;
    return answer;
}
