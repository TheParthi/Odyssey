int solve(vector<int>& categories) {
    vector<int> reps;
    for (int i = 0; i < (int)categories.size(); i++) {
        bool found = false;
        for (int r : reps) {
            if (categories[i] == categories[r]) {
                found = true;
                break;
            }
        }
        if (!found) reps.push_back(i);
    }
    return reps.size();
}
