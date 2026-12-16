int solve(vector<Task>& tasks, int target) {
    int tally[3] = {0, 0, 0};
    for (size_t i = 0; i < tasks.size(); i++) tally[tasks[i].status] += 1;
    return tally[target];
}
