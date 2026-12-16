int solve(vector<string>& tasks, int n) {
    unordered_map<string, int> count;
    for (auto& c : tasks) count[c]++;
    int most = 0;
    for (auto& [c, v] : count) most = max(most, v);
    int tied = 0;
    for (auto& [c, v] : count) if (v == most) tied++;
    int frame = (most - 1) * (n + 1) + tied;
    return max((int)tasks.size(), frame);
}
