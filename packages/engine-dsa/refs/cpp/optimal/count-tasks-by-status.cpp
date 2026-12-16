int solve(vector<Task>& tasks, int target) {
    int count = 0;
    for (auto& t : tasks) if (t.status == target) count++;
    return count;
}
