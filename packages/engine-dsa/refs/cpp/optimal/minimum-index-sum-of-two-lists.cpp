vector<string> solve(vector<string>& list1, vector<string>& list2) {
    unordered_map<string, int> pos;
    for (int i = 0; i < (int)list1.size(); i++) pos[list1[i]] = i;
    int best = INT_MAX;
    vector<string> res;
    for (int j = 0; j < (int)list2.size() && j <= best; j++) {
        auto it = pos.find(list2[j]);
        if (it == pos.end()) continue;
        int total = it->second + j;
        if (total < best) { best = total; res.clear(); res.push_back(list2[j]); }
        else if (total == best) res.push_back(list2[j]);
    }
    return res;
}
