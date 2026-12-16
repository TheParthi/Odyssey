vector<string> solve(vector<string>& features, vector<string>& responses) {
    int f = features.size();
    vector<int> count(f, 0);
    for (int i = 0; i < f; i++) {
        int c = 0;
        for (const string& r : responses) {
            vector<string> words;
            string cur;
            for (char ch : r) {
                if (ch == ' ') {
                    words.push_back(cur);
                    cur.clear();
                } else {
                    cur += ch;
                }
            }
            words.push_back(cur);
            if (find(words.begin(), words.end(), features[i]) != words.end()) {
                c++;
            }
        }
        count[i] = c;
    }
    vector<int> order(f);
    for (int i = 0; i < f; i++) {
        order[i] = i;
    }
    sort(order.begin(), order.end(), [&](int a, int b) {
        if (count[a] != count[b]) return count[a] > count[b];
        return a < b;
    });
    vector<string> out;
    for (int i : order) {
        out.push_back(features[i]);
    }
    return out;
}
