int solve(vector<int>& nums) {
    unordered_map<int, int> count;
    for (int v : nums) count[v]++;
    int answer = -1;
    for (int v : nums) if (count[v] == 1) answer = v;
    return answer;
}
