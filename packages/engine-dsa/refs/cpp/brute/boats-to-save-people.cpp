int solve(vector<int>& people, int limit) {
    vector<int> w = people;
    sort(w.begin(), w.end(), greater<int>());
    vector<bool> used(w.size(), false);
    int boats = 0;
    for (size_t i = 0; i < w.size(); i++) {
        if (used[i]) continue;
        used[i] = true;
        boats++;
        for (size_t j = i + 1; j < w.size(); j++) {
            if (!used[j] && w[i] + w[j] <= limit) { used[j] = true; break; }
        }
    }
    return boats;
}
