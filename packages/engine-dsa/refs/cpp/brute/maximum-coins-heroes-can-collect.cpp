vector<int> solve(vector<int>& heroes, vector<int>& monsters, vector<int>& coins) {
    vector<int> ans;
    for (size_t i = 0; i < heroes.size(); i++) {
        int total = 0;
        for (size_t j = 0; j < monsters.size(); j++) {
            if (monsters[j] <= heroes[i]) {
                total += coins[j];
            }
        }
        ans.push_back(total);
    }
    return ans;
}
