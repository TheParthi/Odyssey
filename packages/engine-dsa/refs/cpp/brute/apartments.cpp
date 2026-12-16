int solve(vector<int>& applicants, vector<int>& apartments, int k) {
    vector<int> want = applicants;
    sort(want.begin(), want.end());
    vector<bool> taken(apartments.size(), false);
    int matched = 0;
    for (int size : want) {
        int pick = -1;
        for (int j = 0; j < (int) apartments.size(); j++) {
            if (!taken[j] && llabs((long long) apartments[j] - size) <= k && (pick == -1 || apartments[j] < apartments[pick])) pick = j;
        }
        if (pick != -1) {
            taken[pick] = true;
            matched++;
        }
    }
    return matched;
}
