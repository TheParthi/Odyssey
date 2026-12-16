vector<string> solve(vector<string>& tasks, vector<vector<string>>& resources, vector<string>& available) {
    unordered_set<string> have(available.begin(), available.end());
    vector<string> done;
    bool changed = true;
    while (changed) {
        changed = false;
        for (size_t i = 0; i < tasks.size(); i++) {
            if (have.count(tasks[i])) continue;
            bool ready = true;
            for (const string& r : resources[i]) {
                if (!have.count(r)) { ready = false; break; }
            }
            if (ready) {
                have.insert(tasks[i]);
                done.push_back(tasks[i]);
                changed = true;
            }
        }
    }
    return done;
}
