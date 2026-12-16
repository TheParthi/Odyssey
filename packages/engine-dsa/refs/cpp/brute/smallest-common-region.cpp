string solve(vector<vector<string>>& regions, string& region1, string& region2) {
    map<string, string> parent;
    for (auto& row : regions) {
        for (size_t k = 1; k < row.size(); k++) parent[row[k]] = row[0];
    }
    string a = region1;
    string answer = "";
    bool haveA = true;
    while (answer.empty() && haveA) {
        string b = region2;
        bool haveB = true;
        while (haveB && b != a) {
            auto it = parent.find(b);
            if (it == parent.end()) haveB = false;
            else b = it->second;
        }
        if (haveB && b == a) answer = a;
        auto it = parent.find(a);
        if (it == parent.end()) haveA = false;
        else a = it->second;
    }
    return answer;
}
