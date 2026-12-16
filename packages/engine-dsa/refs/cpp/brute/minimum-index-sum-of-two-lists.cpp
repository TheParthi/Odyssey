vector<string> solve(vector<string>& list1, vector<string>& list2) {
    int best = INT_MAX;
    vector<string> res;
    for (int i = 0; i < (int)list1.size(); i++) {
        for (int j = 0; j < (int)list2.size(); j++) {
            if (list1[i] != list2[j]) continue;
            if (i + j < best) {
                best = i + j;
                res = {list1[i]};
            } else if (i + j == best) {
                res.push_back(list1[i]);
            }
        }
    }
    return res;
}
